import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { isMapLatLng, normalizeSectorRing, sectorAreaKm2, parseMapGeoJson, sectorFeature, markerFeature } from '../src/utils/sectorGeoJson';

const collection = (...features) => ({type:'FeatureCollection',features});
const polygon = (ring, properties = {}) => ({type:'Feature',properties,geometry:{type:'Polygon',coordinates:[ring]}});
const point = (coordinates, properties = {type:'WATER'}) => ({type:'Feature',properties,geometry:{type:'Point',coordinates}});
const parse = (...features) => parseMapGeoJson(collection(...features),'fixture.geojson','test',1234);
const square = [[10.725,59.941],[10.737,59.941],[10.737,59.950],[10.725,59.950]];
const relativeError = (actual, expected) => Math.abs(actual-expected)/expected;

test('normalizes clockwise/open rings, preserves lon/lat boundaries and closes export once', () => {
  const s = parse(polygon([...square].reverse(),{name:'Alpha',status:'cleared',priority:'HIGH',assigned_team:'Team A',notes:'Test',areaKm2:999})).sectors[0];
  assert.equal(s.coordinates.length,4);
  assert.deepEqual(s.coordinates, square.map(([lng,lat])=>[lat,lng]));
  assert.ok(s.areaKm2 < 1);
  const out = sectorFeature(s);
  assert.deepEqual(out.geometry.coordinates[0],[...square,square[0]]);
  const restored = parse(out).sectors[0];
  assert.deepEqual(restored,s);
});

test('matches independently calculated WGS84 reference areas within 1% for local fixtures', () => {
  // pyproj.Geod(ellps='WGS84').polygon_area_perimeter; ellipsoidal geodesic edges.
  const cases = [
    [[[0,0],[.01,0],[.01,.01],[0,.01]],1.2309072049932537],
    [square,0.6725134408864974],
    [[[10.733,59.95],[10.748,59.95],[10.748,59.962],[10.733,59.962]],1.1205031114444732],
    [[[10.748,59.943],[10.762,59.943],[10.762,59.958],[10.748,59.958]],1.3074691252908706],
  ];
  for (const [ring,reference] of cases) {
    const result=sectorAreaKm2(normalizeSectorRing(ring));
    assert.ok(relativeError(result,reference)<0.01,`${result} vs ${reference}`);
  }
});

test('concave polygon remains valid; area subtracts the missing rectangle', () => {
  const concave=[[0,0],[.02,0],[.02,.01],[.01,.01],[.01,.02],[0,.02]];
  const a=sectorAreaKm2(normalizeSectorRing(concave));
  const b=sectorAreaKm2(normalizeSectorRing([[0,0],[.02,0],[.02,.02],[0,.02]]));
  assert.ok(Math.abs(a/b-.75)<.00001);
});

test('rejects unsupported, degenerate and self-intersecting geometries', () => {
  const invalid = [
    [{type:'Feature',properties:{},geometry:{type:'MultiPolygon',coordinates:[[square]]}},/MultiPolygons/],
    [{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[square,square]}},/holes/],
    [polygon([[0,0],[1,1],[0,1],[1,0]]),/self-intersects/],
    [polygon([[0,0],[1,0],[2,0]]),/zero area|doubles back/],
    [polygon([[0,0],[1,0],[1,1],[1,0]]),/repeated vertices/],
    [polygon([[179,0],[-179,0],[-179,1],[179,1]]),/antimeridian/],
    [polygon([[0,0],[1,0],[1,91]]),/coordinates/],
    [polygon([[0,0,100],[1,0],[1,1]]),/two finite coordinates/],
    [point([10,89]),/Web Mercator/],
    [point([181,59]),/coordinates/],
    [point([10,NaN]),/coordinates/],
    [point(['10',59]),/coordinates/],
  ];
  for (const [f,pattern] of invalid) assert.throws(()=>parse(f),pattern);
  assert.equal(isMapLatLng(59.9,10.7),true);
  assert.equal(isMapLatLng(90,10.7),false);
});

test('classified marker points round trip; simulated peers are not restored as operational markers', () => {
  const source=point([10.74,59.95],{type:'MEDICAL',createdBy:'A',remarks:'Test',priority:'HIGH',timestamp:1234,elevationMeters:23});
  const imported=parse(source,point([10.73,59.94],{simulated:true,callsign:'DEMO'}));
  assert.equal(imported.skippedDemoPeers,1);
  assert.equal(imported.markers.length,1);
  const m=imported.markers[0];
  assert.equal(m.latitude,59.95);
  assert.equal(m.longitude,10.74);
  assert.deepEqual(markerFeature(m).geometry.coordinates,[10.74,59.95]);
  assert.deepEqual(parse(markerFeature(m)).markers[0],m);
  assert.throws(()=>parse(point([10,59],{simulated:true,type:'WATER'})),/Simulated points/);
});

test('mixed invalid file fails with feature index, no partial result or input mutation', () => {
  const data=collection(polygon(square),point([10,59],{type:'UNKNOWN'}));
  const before=JSON.stringify(data);
  assert.throws(()=>parseMapGeoJson(data,'fixture','x'),/Feature 2: Point must specify/);
  assert.equal(JSON.stringify(data),before);
});

test('validates operational properties and CRS instead of silently coercing them', () => {
  assert.throws(()=>parse(polygon(square,{status:'complete'})),/Invalid status/);
  assert.throws(()=>parse(polygon(square,{priority:1})),/Invalid priority/);
  assert.throws(()=>parse(polygon(square,{name:null})),/name must be text/);
  assert.throws(()=>parse(polygon(square,{assignedTeam:'A',assigned_team:'B'})),/Conflicting/);
  assert.throws(()=>parse(point([10,59],{type:'WATER',timestamp:'yesterday'})),/timestamp/);
  assert.throws(()=>parseMapGeoJson({...collection(polygon(square)),crs:{}},'fixture','x'),/CRS/);
});
