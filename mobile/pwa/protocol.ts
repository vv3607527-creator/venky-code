// Pure protocol & live-state helpers for the Connect web companion (tested in node).
import type { PendingRequest } from '../src/connect/types.ts'

const MAX_STREAM_TEXT = 120_000

export interface LiveState {
  epoch?: string
  seqByTask: Record<string, number>
  statusByTask: Record<string, string>
  approvals: PendingRequest[]
  inputs: PendingRequest[]
  streamText: string
  activity: string
}

export type InboundResult =
  | { kind: 'res'; message: Record<string, unknown> }
  | { kind: 'events'; lagged: boolean; touchedActive: boolean }
  | { kind: 'finished'; sessionId: string; status: string; touchedActive: boolean }
  | { kind: 'rejected' }
  | { kind: 'ignored' }

export interface StartInput {
  projectId: string
  repo: string
  provider: string
  model: string
  prompt: string
  startId: string
}

export const createLiveState = (): LiveState => ({
  seqByTask: {},
  statusByTask: {},
  approvals: [],
  inputs: [],
  streamText: '',
  activity: '',
})

export function resetActiveLive(state: LiveState): void {
  state.approvals = []
  state.inputs = []
  state.streamText = ''
  state.activity = ''
}

function recordSeq(state: LiveState, sessionId: string, seq: unknown): void {
  if (typeof seq !== 'number' || !Number.isFinite(seq) || seq < 0) return
  const prev = state.seqByTask[sessionId]
  if (prev === undefined || seq > prev) state.seqByTask[sessionId] = seq
}

export function seedSubscribedTask(task: { sessionId?: unknown; status?: unknown; seq?: unknown; pending?: unknown }, activeTask: string, state: LiveState): void {
  if (typeof task.sessionId !== 'string') return
  const sessionId = task.sessionId
  if (typeof task.status === 'string') state.statusByTask[sessionId] = task.status
  recordSeq(state, sessionId, task.seq)
  if (sessionId !== activeTask || !Array.isArray(task.pending)) return
  state.approvals = []
  state.inputs = []
  for (const item of task.pending) {
    if (!item || typeof item !== 'object') continue
    const req = item as PendingRequest
    if (typeof req.requestId !== 'string') continue
    if (req.kind === 'approval' && !state.approvals.some(p => p.requestId === req.requestId)) {
      state.approvals.push(req)
    } else if (req.kind === 'input_request' && !state.inputs.some(p => p.requestId === req.requestId)) {
      state.inputs.push(req)
    }
  }
}

export function buildSubscribeParams(sessionId: string, state: LiveState): Record<string, unknown> {
  const params: Record<string, unknown> = { sessionIds: [sessionId] }
  if (state.epoch) params.epoch = state.epoch
  const seq = state.seqByTask[sessionId]
  if (typeof seq === 'number' && Number.isFinite(seq) && seq >= 0) {
    params.afterSeq = { [sessionId]: seq }
  }
  return params
}

export function buildStartParams(input: StartInput): Record<string, unknown> {
  const prompt = input.prompt.trim()
  const provider = input.provider.trim()
  const model = input.model.trim()
  const projectId = input.projectId.trim()
  const repo = input.repo.trim()
  if (!prompt) throw new Error('Enter a prompt to start a task.')
  if (!provider || !model) throw new Error('Choose a provider and model.')
  if (repo) {
    if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(repo)) throw new Error('Enter the repository as owner/repo.')
    return { repo, prompt, provider, model, worktree: false, startId: input.startId }
  }
  if (!projectId) throw new Error('Choose a project or enter a GitHub repository.')
  return { projectId, prompt, provider, model, worktree: false, startId: input.startId }
}

/** Handles a decrypted host message after checking replay freshness (`ts`/`nonce`) on every `res` and `event`. */
export function handleInboundMessage(
  msg: unknown,
  activeTask: string,
  state: LiveState,
  checkReplay: (ts: unknown, nonce: unknown) => boolean,
): InboundResult {
  if (!msg || typeof msg !== 'object') return { kind: 'ignored' }
  const m = msg as Record<string, unknown>
  if (m.type !== 'res' && m.type !== 'event') return { kind: 'ignored' }
  if (!checkReplay(m.ts, m.nonce)) return { kind: 'rejected' }
  if (m.type === 'res') return { kind: 'res', message: m }

  const name = m.name
  const data = m.data && typeof m.data === 'object' ? (m.data as Record<string, unknown>) : null
  if (!data) return { kind: 'ignored' }

  if (name === 'agent.events') {
    if (typeof data.epoch === 'string') state.epoch = data.epoch
    const events = Array.isArray(data.events) ? data.events : []
    let touchedActive = false
    for (const raw of events) {
      if (!raw || typeof raw !== 'object') continue
      const ev = raw as Record<string, unknown>
      const sessionId = typeof ev.sessionId === 'string' ? ev.sessionId : ''
      if (!sessionId) continue
      recordSeq(state, sessionId, ev.seq)
      const kind = typeof ev.kind === 'string' ? ev.kind : ''
      const text = typeof ev.text === 'string' ? ev.text : ''
      const requestId = typeof ev.requestId === 'string' ? ev.requestId : ''
      const isActive = sessionId === activeTask
      if (isActive) touchedActive = true

      if (kind === 'approval') {
        state.statusByTask[sessionId] = 'waiting'
        if (isActive && requestId && !state.approvals.some(p => p.requestId === requestId)) {
          state.approvals.push({ kind: 'approval', requestId, text, data: ev.data, tool: ev.tool as PendingRequest['tool'] })
          state.activity = 'Waiting for approval'
        }
      } else if (kind === 'input_request') {
        state.statusByTask[sessionId] = 'waiting'
        if (isActive && requestId && !state.inputs.some(p => p.requestId === requestId)) {
          state.inputs.push({ kind: 'input_request', requestId, text, data: ev.data })
          state.activity = 'Waiting for your answer'
        }
      } else if (kind === 'approval_cancelled' || kind === 'input_cancelled') {
        if (isActive && requestId) {
          state.approvals = state.approvals.filter(p => p.requestId !== requestId)
          state.inputs = state.inputs.filter(p => p.requestId !== requestId)
          if (state.approvals.length + state.inputs.length === 0) {
            state.statusByTask[sessionId] = 'running'
            state.activity = 'Working…'
          }
        }
      } else if (isActive) {
        if (kind === 'message_start') {
          if (state.streamText) state.streamText = (state.streamText + '\n\n').slice(-MAX_STREAM_TEXT)
          state.statusByTask[sessionId] = 'running'
        } else if (kind === 'text') {
          state.streamText = (state.streamText + text).slice(-MAX_STREAM_TEXT)
          if (text.trim()) state.activity = 'Generating response'
          state.statusByTask[sessionId] = 'running'
        } else if (kind === 'tool') {
          const tool = ev.tool && typeof ev.tool === 'object' ? (ev.tool as { name?: unknown; status?: unknown }) : null
          const tName = typeof tool?.name === 'string' ? tool.name : 'tool'
          const tStatus = typeof tool?.status === 'string' ? tool.status : 'running'
          state.activity = tStatus === 'running' ? `Running ${tName}` : 'Working…'
          if (tStatus !== 'running') {
            state.streamText = (state.streamText + `\n[${tName}: ${tStatus}]`).slice(-MAX_STREAM_TEXT)
          }
          state.statusByTask[sessionId] = 'running'
        } else if (kind === 'status') {
          if (text) state.activity = text
          state.statusByTask[sessionId] = 'running'
        } else if (kind === 'error') {
          if (text) state.streamText = (state.streamText + `\n[Error] ${text}`).slice(-MAX_STREAM_TEXT)
        }
      } else if (kind === 'text' || kind === 'tool' || kind === 'status' || kind === 'message_start') {
        state.statusByTask[sessionId] = 'running'
      }
    }
    return { kind: 'events', lagged: data.lagged === true, touchedActive }
  }

  if (name === 'run.finished') {
    const sessionId = typeof data.sessionId === 'string' ? data.sessionId : ''
    if (!sessionId) return { kind: 'ignored' }
    recordSeq(state, sessionId, data.seq)
    const status = typeof data.status === 'string'
      ? data.status
      : data.stopped === true
        ? 'stopped'
        : data.successful === true
          ? 'idle'
          : 'failed'
    state.statusByTask[sessionId] = status
    const touchedActive = sessionId === activeTask
    if (touchedActive && status !== 'running') {
      state.approvals = []
      state.inputs = []
      state.activity = status === 'stopped' ? 'Stopped' : status === 'failed' ? 'Failed' : 'Completed'
    }
    return { kind: 'finished', sessionId, status, touchedActive }
  }

  return { kind: 'ignored' }
}
