"""Repair the known Tauri gzip RPM digest defect in unsigned review packages."""

import gzip
import hashlib
from pathlib import Path
import re
import struct
import sys


def sha(data):
    return hashlib.sha256(data).hexdigest().encode('ascii')


def header(data, start, region):
    magic, count, size = struct.unpack_from('>8sII', data, start)
    store = start + 16 + count * 16
    end = store + size
    if magic.hex() != '8eade80100000000' or not (0 < count <= 4096 and 16 <= size <= 16777216 and end <= len(data)):
        raise ValueError('Invalid RPM header')
    entries = {}
    for position in range(start + 16, store, 16):
        tag, kind, offset, length = struct.unpack_from('>4I', data, position)
        if tag in entries or offset >= size:
            raise ValueError('Invalid RPM tag offset')
        entries[tag] = (kind, store + offset, length)
    if entries.get(region) != (7, end - 16, 16) or struct.unpack_from('>IIiI', data, end - 16) != (region, 7, -count * 16, 16):
        raise ValueError('Invalid RPM region')
    return entries, end


def text_tag(data, tags, tag):
    kind, offset, count = tags[tag]
    if kind not in (6, 8) or count != 1:
        raise ValueError(f'Unexpected type or count for RPM tag {tag}')
    return data[offset:data.index(b'\0', offset)]


def repair(data):
    if data[:4] != bytes.fromhex('edabeedb'):
        raise ValueError('Unexpected RPM file')
    signature, sig_end = header(data, 96, 62)
    if set(signature) != {62, 273}:
        raise ValueError('This repair requires an unsigned Tauri RPM')
    start = (sig_end + 7) & ~7
    tags, payload = header(data, start, 63)
    if text_tag(data, signature, 273) != sha(data[start:payload]):
        raise ValueError('Existing RPM header digest does not match')
    if [text_tag(data, tags, t) for t in (1000, 1022, 1124, 1125)] != [b'venky-code', b'aarch64', b'cpio', b'gzip']:
        raise ValueError('Expected VENKY Code ARM64 with a gzip CPIO payload')
    if text_tag(data, tags, 5092) != sha(data[payload:]):
        raise ValueError('Existing RPM compressed digest does not match')
    old = text_tag(data, tags, 5097)
    if re.fullmatch(b'[a-f0-9]{64}', old) is None:
        raise ValueError('Unexpected existing RPM alternate digest')
    unpacked = gzip.decompress(data[payload:])
    if b'TRAILER!!!\0' not in unpacked[-1024:]:
        raise ValueError('Unexpected CPIO payload')
    digest = sha(unpacked)
    if old == digest:
        return False
    offset = tags[5097][1]
    data[offset:offset + 64] = digest
    offset = signature[273][1]
    data[offset:offset + 64] = sha(data[start:payload])
    return True


def main(path):
    if path.stat().st_size > 128 * 1024 * 1024:
        raise ValueError('RPM exceeds the review size limit')
    data = bytearray(path.read_bytes())
    if repair(data):
        scratch = path.with_suffix('.rpm.digest-tmp')
        with scratch.open('xb') as target:
            target.write(data)
        scratch.replace(path)
        print(f'{path.name}: repaired alternate payload SHA-256 and its header digest')
    else:
        print(f'{path.name}: alternate payload SHA-256 already matches')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
