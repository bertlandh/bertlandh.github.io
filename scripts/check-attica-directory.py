"""Validate the public, approved-only Attica alumni directory data."""
import json
from pathlib import Path
import sys

ALLOWED = {'display_name','generation','professional_field','field_of_study','city','country','bio','networking_interests','verified','approved','publish_consent','photo','photo_alt','photo_consent'}
REQUIRED = {'display_name':80,'generation':80,'professional_field':120,'country':80}
OPTIONAL = {'field_of_study':120,'city':80,'bio':600}

def validate(records):
    if not isinstance(records,list): raise ValueError('Directory must be a JSON array.')
    seen=set()
    for i,record in enumerate(records):
        if not isinstance(record,dict): raise ValueError(f'Record {i}: expected an object.')
        if set(record)-ALLOWED: raise ValueError(f'Record {i}: unsupported/private fields are not allowed.')
        if any(record.get(flag) is not True for flag in ('approved','verified','publish_consent')):
            raise ValueError(f'Record {i}: only verified, approved, consented records belong in public source.')
        for key,limit in REQUIRED.items():
            value=record.get(key)
            if not isinstance(value,str) or not value.strip() or len(value)>limit: raise ValueError(f'Record {i}: invalid {key}.')
        for key,limit in OPTIONAL.items():
            value=record.get(key,'')
            if not isinstance(value,str) or len(value)>limit: raise ValueError(f'Record {i}: invalid {key}.')
        photo=record.get('photo')
        if photo:
            if not isinstance(photo,str) or not photo.startswith('/demos/attica/assets/alumni/') or '..' in photo or '?' in photo:
                raise ValueError(f'Record {i}: profile photo must use an approved local alumni asset.')
            if record.get('photo_consent') is not True or not isinstance(record.get('photo_alt'),str) or not record['photo_alt'].strip():
                raise ValueError(f'Record {i}: photo requires publication consent and descriptive alt text.')
        interests=record.get('networking_interests',[])
        if not isinstance(interests,list) or any(not isinstance(x,str) or len(x)>200 for x in interests): raise ValueError(f'Record {i}: invalid networking interests.')
        identity=(record['display_name'].strip().casefold(),record['generation'].strip().casefold())
        if identity in seen: raise ValueError(f'Record {i}: duplicate display name and generation; review before publishing.')
        seen.add(identity)
    return len(records)

if __name__=='__main__':
    path=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'_data/attica_alumni.json'
    count=validate(json.loads(path.read_text(encoding='utf-8')))
    print(f'Attica directory checks passed: {count} approved public profiles; no unsupported/private fields.')
