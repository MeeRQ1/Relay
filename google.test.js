import test from 'node:test';
import assert from 'node:assert/strict';
import {allowed,destination} from './google.js';

test('homepage goes to Google',()=>assert.equal(destination(''),'https://www.google.com/?hl=en'));
test('input cannot change target or add parameters',()=>{
  const value='https://example.org/?x=1&next=2#foo';
  const url=new URL(destination(value));
  assert.equal(url.origin+url.pathname,'https://www.google.com/search');
  assert.deepEqual([...url.searchParams],[['q',value],['hl','en']]);
});
test('reject other origins, credentials and non-HTTPS requests',()=>{
  assert.ok(allowed(destination('hello')));
  for(const url of ['http://www.google.com','https://www.google.com.example.org','https://127.0.0.1','https://www.google.com:8443','https://user@www.google.com','file:///etc/hosts'])
    assert.equal(allowed(url),false);
});
