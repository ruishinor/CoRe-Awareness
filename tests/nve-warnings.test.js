import {test,expect} from 'bun:test';
import {parseNveWarnings,warningUrl} from '../src/domain/nveWarnings';
const day='2026-11-30',fixture={Id:1,EventId:2,Version:1,CapStatus:'actual',ActivityLevel:3,MainText:'Synthetic warning',WarningText:'Synthetic only',Area:'Synthetic area',MunicipalityList:[{Id:301},{Id:3205}],PublishTime:'30/11/2026 12:00:00',ValidFrom:'2026-11-30T12:00:00+01:00',ValidTo:'2026-11-30T20:00:00+01:00'};
test('NVE candidate uses fixed documented endpoint and explicit day, not user location',()=>{
 expect(warningUrl('flood',day).href).toBe('https://api01.nve.no/hydrology/forecast/flood/v1.0.8/api/Warning/1/2026-11-30/2026-11-30');
 expect(()=>warningUrl('arbitrary',day)).toThrow();expect(()=>warningUrl('flood','2026-02-30')).toThrow();
});
test('actual warnings retain source identity and precision without fabricating timestamps or geometry',()=>{
 const s=parseNveWarnings('landslide',[fixture,fixture,{...fixture,CapStatus:'test'}],day,100);
 expect(s.reports.length).toBe(1);expect(s.excludedNonActual).toBe(1);const r=s.reports[0];
 expect(r.municipalityIds).toEqual(['0301','3205']);expect(r.publishedAt).toBeNull();expect(r.publishedRaw).toBe(fixture.PublishTime);expect(r.observedAt).toBeNull();expect(r.geometry).toBeNull();expect(r.status).toBe('reported hazard warning');expect(r.license).toBe('NLOD');
 expect(parseNveWarnings('flood',[],day,100).limitations).toContain('not proof of safety');
});
test('malformed and contradictory records fail closed',()=>{
 expect(()=>parseNveWarnings('flood',[fixture,{...fixture,MainText:'Conflict'}],day,100)).toThrow();
 expect(()=>parseNveWarnings('flood',[{...fixture,CapStatus:undefined}],day,100)).toThrow();
 expect(()=>parseNveWarnings('flood',[{...fixture,MunicipalityList:[{Id:-1}]}],day,100)).toThrow();
 expect(()=>parseNveWarnings('flood',{error:'bad response'},day,100)).toThrow();
});

test('legacy source accepts the observed decimal-string identifiers and warning level without coercing malformed values',()=>{
 const row={...fixture,Id:'584984',EventId:'148530',Version:2,ActivityLevel:'2',MunicipalityList:[{Id:'0301'}]};
 const report=parseNveWarnings('flood',[row],day,100).reports[0];
 expect(report.reportId).toBe('584984');expect(report.eventId).toBe('148530');expect(report.level).toBe(2);expect(report.municipalityIds).toEqual(['0301']);
 for(const value of ['1e3',' 2','2.5','-1','',true,'9007199254740992']) expect(()=>parseNveWarnings('flood',[{...row,Id:value}],day,100)).toThrow();
});
