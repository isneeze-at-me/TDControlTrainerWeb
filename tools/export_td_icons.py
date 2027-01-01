"""Convert the approved desktop trainer's specific WPF icon dictionary to SVG.

This is a deliberately scoped decoder for the recorded resource version, not a
general BAML reader. Original artwork is not reinterpreted or redrawn.
WPF BAML and StreamGeometry binary format references (MIT):
https://github.com/dotnet/wpf/blob/main/src/Microsoft.DotNet.Wpf/src/PresentationFramework/System/Windows/Markup/BamlRecords.cs
https://github.com/dotnet/wpf/blob/main/src/Microsoft.DotNet.Wpf/src/PresentationCore/MS/internal/Media/ParserStreamGeometryContext.cs
https://github.com/dotnet/wpf/blob/main/src/Microsoft.DotNet.Wpf/src/PresentationCore/MS/internal/Media/XamlSerializationHelper.cs
"""
import argparse
import hashlib
import struct
from pathlib import Path
from xml.sax.saxutils import escape

EXPECTED = '4c34d7ef318be9769a0c85768237931896bccc397fb98d12fc589aff41f2d8f1'
KEYS = {'help': ('Info',0x4c), 'keyboard': ('Keyboard',0x4f),
        'switcher': ('Switcher',0xbf), 'dashboard': ('More',0x5e),
        'pause': ('Pause',0x71), 'continuous': ('ContinuousMode',0x16),
        'copy': ('Copy',0x19), 'cut': ('Cut',0x1c), 'paste': ('Paste',0x6e),
        'calibrate': ('Calibrate',0x09), 'notepad': ('NotepadTop',0x6b),
        'settings': ('Settings',0x8d), 'sleep': ('Sleep',0x93),
        'exit': ('ExitApp',0x37), 'close': ('Close',0x0f),
        'resume': ('StartGaze',0x96), 'pause-accent': ('Pause',0x6f),
        'keyboard-resize': ('KeyboardResize',0x52), 'keyboard-move-down': ('MoveKeyboardDown',0x60),
        'keyboard-move-up': ('MoveKeyboardUp',0x62), 'keyboard-language': ('ChangeKeyboardLanguage',0xaf),
        'keyboard-trace': ('TraceToggle',0xc1),
        'switcher-edit': ('Edit',0x2e), 'switcher-done': ('CheckMark',0x0c),
        'switcher-minus': ('Minus',0x73), 'switcher-plus': ('Plus',0x75),
        'mode-right-click': ('RightClick',0x7f),
        'mode-left-click': ('LeftClick',0x54),
        'mode-activator': ('RadialMenu',0x7b),
        'mode-scroll': ('Scroll',0x82),
        'mode-drag-drop': ('DragDrop',0x2b),
        'mode-drop': ('Drop',0x2d),
        'mode-hold-drag': ('HoldAndDrag',0x41),
        'mode-left-click-dark': ('LeftClick',0x53),
        'mode-double-click-dark': ('DoubleClick',0x24),
        'mode-fine-tune': ('FineTune',0x3e),
        'mode-fine-tune-dark': ('FineTune',0x3d),
        'mode-double-click': ('DoubleClick',0x25),
        'mode-shift': ('ModifierShift',0x5b),
        'mode-control': ('ModifierControl',0x59),
        'mode-alt': ('ModifierAlt',0x57),
        'mode-lock': ('Lock',0xf8),
        'mode-overlays': ('Overlays',0xc7),
        'mode-xbox-left-trigger': ('Xbox.LeftTrigger',0xe9),
        'mode-xbox-left-bumper': ('Xbox.LeftBumper',0xed),
        'mode-xbox-right-trigger': ('Xbox.RightTrigger',0xeb),
        'mode-xbox-right-bumper': ('Xbox.RightBumper',0xef),
        'mode-xbox-dpad-up': ('Xbox.DpadUp',0xdb),
        'mode-xbox-dpad-left': ('Xbox.DpadLeft',0xd7),
        'mode-xbox-dpad-right': ('Xbox.DpadRight',0xd9),
        'mode-xbox-dpad-down': ('Xbox.DpadDown',0xd5),
        'mode-xbox-y': ('Xbox.Y',0xd3),
        'mode-xbox-x': ('Xbox.X',0xd1),
        'mode-xbox-b': ('Xbox.B',0xcf),
        'mode-xbox-a': ('Xbox.A',0xcd),
        'mode-xbox-view': ('Xbox.View',0xe5),
        'mode-xbox-menu': ('Xbox.Menu',0xe7),
        'mode-xbox-left-stick-press': ('Xbox.LeftStickPress',0xdf),
        'mode-xbox-right-stick-press': ('Xbox.RightStickPress',0xe3)}
BRUSH = {2:'#FAFAFA', 3:'#FFD267', 6:'#111111'}
KEY_START, VALUE_START = 8022,13902
FIXED = {3:3,4:0,7:2,8:0,11:2,12:0,46:2,56:4}
VARIABLE = {6,36,52}

def variable_length(data,p):
    n=0
    for shift in range(0,35,7):
        v=data[p];p+=1;n|=(v&127)<<shift
        if v<128:return n,p
    raise ValueError('invalid BAML length')

def resources(data):
    p=KEY_START
    result={}
    while p<VALUE_START:
        assert data[p:p+2]==bytes((38,9))
        key,offset=struct.unpack_from('<Hi',data,p+2)
        p+=10
        brushes=[]
        while p<VALUE_START and data[p]==55:
            assert data[p+1]==0
            brushes.append(struct.unpack_from('<H',data,p+2)[0])
            p+=4
        result[key]=(offset,brushes)
    assert p==VALUE_START
    return result

def records(data,start,end):
    p=start
    while p<end:
        kind=data[p];p+=1
        if kind in FIXED:
            stop=p+FIXED[kind]
        elif kind in VARIABLE:
            size,start=variable_length(data,p)
            stop=p+size;p=start
        else:
            raise ValueError(f'unexpected BAML record {kind} at {p-1}')
        assert stop<=end
        yield kind,data[p:stop]
        p=stop
    assert p==end

def geometry(data):
    p=0;commands=[];points=[];closed=False;rule='evenodd'
    def byte():
        nonlocal p
        n=data[p];p+=1;return n
    def unpack(fmt):
        nonlocal p
        n=struct.unpack_from(fmt,data,p)[0];p+=struct.calcsize(fmt);return n
    def scalar(scaled=False):
        if scaled:return unpack('<i')/1_000_000
        t=byte()
        if t in (1,2,3):return {1:0,2:1,3:-1}[t]
        if t==4:return unpack('<i')/1_000_000
        if t==5:return unpack('<d')
        raise ValueError(f'unknown float encoding {t}')
    def point(flags=0):
        x,y=scalar(bool(flags&64)),scalar(bool(flags&128))
        points.append((x,y));return x,y
    def fmt(x):
        return format(x,'.12g')
    def pair(pt):
        return ' '.join(map(fmt,pt))
    def add(cmd,*pts):
        commands.append(cmd+' '+' '.join(map(pair,pts)))
    def finish():
        if closed:commands.append('Z')
    while p<len(data):
        flags=byte();kind=flags&15
        if kind==0:
            finish()
            assert flags&16, 'unfilled geometry not supported'
            closed=bool(flags&32);add('M',point(flags))
        elif kind==1:add('L',point(flags))
        elif kind==2:add('Q',point(flags),point())
        elif kind==3:add('C',point(flags),point(),point())
        elif kind in (4,5,6):
            n=unpack('<i');group={4:1,5:2,6:3}[kind]
            assert 0<n<=10000 and n%group==0
            pts=[point() for _ in range(n)]
            for i in range(0,n,group):add({4:'L',5:'Q',6:'C'}[kind],*pts[i:i+group])
        elif kind==7:
            end=point(flags);arcflags=byte()
            rx,ry,angle=scalar(),scalar(),scalar()
            commands.append('A '+' '.join(map(fmt,(rx,ry,angle)))+' '+str(int(bool(arcflags&15)))+' '+str(int(bool(arcflags&240)))+' '+pair(end))
        elif kind==8:
            finish();assert p==len(data);return ' '.join(commands),rule,points
        elif kind==9:rule='nonzero' if flags&16 else 'evenodd'
        else:raise ValueError(f'unknown path opcode {kind}')
    raise ValueError('missing EOF')

def convert(data,destination):
    if hashlib.sha256(data).hexdigest()!=EXPECTED:
        raise ValueError('Unknown resource version. Do not guess at icon mappings.')
    entries=resources(data);ordered=sorted(v[0] for v in entries.values())
    destination.mkdir(parents=True,exist_ok=True)
    for name,(key,keyid) in KEYS.items():
        variant='Accent' if name=='pause-accent' else 'Dark' if name.endswith('-dark') else 'Light'
        name_bytes=f'Icon.{key}.{variant}'.encode()
        assert bytes([len(name_bytes)+4])+struct.pack('<H', keyid)+bytes([len(name_bytes)])+name_bytes in data[:KEY_START]
        offset,refs=entries[keyid]
        end=ordered[ordered.index(offset)+1]
        shapes=[];coords=[];ref=None;inline_fill=None
        for kind,d in records(data,VALUE_START+offset,VALUE_START+end):
            if kind==56:
                attr,ref=struct.unpack('<HH',d);assert attr==4;inline_fill=None
            if kind==6:
                attr,serializer=struct.unpack_from('<HH',d)
                # Edit.Light has a clipped transparent frame preceding the visible
                # reference-brush artwork. Skip only the verified invisible records.
                if name=='switcher-edit' and (attr,serializer)==(6,746):
                    continue
                if name=='switcher-edit' and (attr,serializer)==(4,744):
                    assert d[4:]==bytes.fromhex('01ffffff00')
                    continue
                if name=='switcher-edit' and ref is None:
                    assert (attr,serializer)==(5,746)
                    continue
                if name.startswith('mode-') and (attr,serializer)==(4,744):
                    if d[4:]==bytes.fromhex('01ffffff00'):
                        inline_fill='transparent'
                    else:
                        assert d[4:6]==bytes((2,9)) and d[6:9]==b'#FF' and len(d)==15
                        inline_fill='#'+d[9:].decode('ascii')
                    continue
                assert attr==5 and serializer==746 and (ref is not None or inline_fill is not None)
                if inline_fill=='transparent':
                    continue
                path,rule,pts=geometry(d[4:])
                shapes.append((inline_fill or BRUSH[refs[ref]],rule,path));coords.extend(pts)
        assert len(shapes)==(len(refs) or 1)
        minx,maxx=min(x for x,y in coords),max(x for x,y in coords)
        miny,maxy=min(y for x,y in coords),max(y for x,y in coords)
        # The normal 112-unit artwork and 128-unit Sleep crescent use
        # different design spaces; control points may slightly exceed bounds.
        assert maxx<(136 if name in ('sleep','mode-shift','mode-control','mode-alt') else 120) and maxy<(136 if name in ('sleep','mode-shift','mode-control','mode-alt') else 120) and minx>-10 and miny>-10
        height = {"keyboard": 72, "pause": 96, "resume":96, "pause-accent":96, "cut":96, "calibrate":96, "sleep":128, "mode-shift":128, "mode-control":128, "mode-alt":128}.get(name, 112)
        width = 128 if name in ('sleep','mode-shift','mode-control','mode-alt') else 112
        if name.startswith('mode-') and name not in ('mode-shift','mode-control','mode-alt'):
            # Retain the visible geometry's native proportions. Literal color
            # fills are extracted from the verified ARGB brush records above.
            from math import ceil
            width,height=ceil(maxx),ceil(maxy)
        svg=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">']
        for fill,rule,path in shapes:
            svg.append(f'  <path fill="{fill}" fill-rule="{rule}" d="{escape(path)}"/>')
        svg.append('</svg>')
        (destination/(name+'.svg')).write_text('\n'.join(svg)+'\n',encoding='utf-8')
        print(name,len(shapes),f'control-point bounds {minx:.3f},{miny:.3f} to {maxx:.3f},{maxy:.3f}')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('baml',type=Path);parser.add_argument('output',type=Path)
    args=parser.parse_args();convert(args.baml.read_bytes(),args.output)

