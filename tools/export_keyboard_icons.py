"""Export selected original keyboard paths from the desktop trainer dictionary.

Only the recorded keyboardicons.baml version is accepted. Unlike icons.baml,
these resources contain literal WPF path strings, with F1 indicating nonzero
fill. The explicit resource offsets and path counts prevent guessing mappings.
"""
import hashlib
import re
import struct
import sys
from pathlib import Path

SHA = '63a07b1e495c22b064b3cb83043e75f729da7837c6a7c0a9f98294ed1934f9f2'
KEYS = {
    'key-tab': (1, 'Tab', 4, '0 0 112 112'),
    'key-space': (2, 'Space', 1, '0 0 128 27'),
    'key-shift': (3, 'Shift', 1, '0 0 104 128'),
    'key-backspace': (4, 'Backspace', 2, '0 0 112 80'),
    'key-delete-word': (6, 'ClearWord', 4, '0 0 112 80'),
    'key-up': (8, 'Arrow.Up', 1, '0 0 128 70'),
    'key-right': (9, 'Arrow.Right', 1, '0 0 70 128'),
    'key-down': (10, 'Arrow.Down', 1, '0 0 128 70'),
    'key-left': (11, 'Arrow.Left', 1, '0 0 70 128'),
    'key-back': (13, 'Back', 2, '0 0 112 112'),
    'key-more': (12, 'More', 1, '0 0 96 96'),
}
def convert(data, destination):
    assert hashlib.sha256(data).hexdigest() == SHA, 'Unexpected resource version'
    offsets = []
    for i in range(1831, 2131, 10):
        assert data[i:i+2] == b'\x26\x09'
        key, offset = struct.unpack_from('<Hi', data, i+2)
        assert key == len(offsets)+1
        offsets.append(offset)
    destination.mkdir(parents=True, exist_ok=True)
    for name, (key, resource, count, viewbox) in KEYS.items():
        key_string = ('KeyIcon.'+resource).encode()
        assert struct.pack('<H',key)+bytes([len(key_string)])+key_string in data[:1831]
        chunk = data[2131+offsets[key-1]:2131+offsets[key]]
        paths = re.findall(rb'(F1 )?(M [0-9eE.,+\- MLCAZzQHVST]+)', chunk)
        assert len(paths) == count
        svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}">']
        for fill, path in paths:
            assert path.rstrip().endswith((b'Z', b'z'))
            rule = 'nonzero' if fill else 'evenodd'
            svg.append(f'  <path fill="#FAFAFA" fill-rule="{rule}" d="{path.decode().strip()}"/>')
        svg.append('</svg>')
        (destination/(name+'.svg')).write_text('\n'.join(svg)+'\n',encoding='utf-8')

if __name__ == '__main__':
    convert(Path(sys.argv[1]).read_bytes(), Path(sys.argv[2]))
