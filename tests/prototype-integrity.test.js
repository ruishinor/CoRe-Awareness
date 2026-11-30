import {test,expect} from 'bun:test';
import {calculateDirectLine,escapeHtml} from '../src/utils/geoUtils';
test('direct line has only endpoints and no synthetic terrain or ETA',()=>{
  const line=calculateDirectLine([0,0],[0,1]);
  expect(line.points).toEqual([[0,0],[0,1]]);
  expect(line.distanceMeters).toBeCloseTo(111194.93,0);
  expect(line.bearingDeg).toBeCloseTo(90,5);
  expect(line).not.toHaveProperty('profile');
  expect(calculateDirectLine([0,0],[0,0]).bearingDeg).toBeNull();
});
test('Leaflet text cannot create markup',()=>{
  expect(escapeHtml('<img src=x onerror="alert(1)"> &')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp;');
});
