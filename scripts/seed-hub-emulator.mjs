import assert from 'node:assert/strict';
const authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost=process.env.FIRESTORE_EMULATOR_HOST;
assert.match(authHost??'',/^127\.0\.0\.1:[0-9]+$/,'Local Auth emulator only');
assert.match(firestoreHost??'',/^127\.0\.0\.1:[0-9]+$/,'Local Firestore emulator only');
const project='demo-studio285';
const prefix='projects/'+project+'/databases/(default)/documents';
const root='http://'+firestoreHost+'/v1/'+prefix;
function field(v){
 if(v===null)return{nullValue:null};
 if(v instanceof Date)return{timestampValue:v.toISOString()};
 if(typeof v==='boolean')return{booleanValue:v};
 if(Number.isInteger(v))return{integerValue:v.toString()};
 if(typeof v==='number')return{doubleValue:v};
 if(Array.isArray(v))return{arrayValue:{values:v.map(field)}};
 if(typeof v==='object')return{mapValue:{fields:fields(v)}};
 return{stringValue:String(v)};
}
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,field(v)]));
const write=(path,data,times=[])=>({update:{name:prefix+'/'+path,fields:fields(data)},...(times.length?{updateTransforms:times.map(fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'}))}:{})});
for(const [username,artist,alias] of [['hub-alpha','Alpha Demo','A1234567890123456789'],['hub-beta','Beta Demo','B1234567890123456789']]){
 const result=await fetch('http://'+authHost+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-studio285',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:username+'@users.studio285.app',password:'fixture-only',returnSecureToken:true})});
 assert.equal(result.status,200,await result.clone().text());const {localId:uid}=await result.json();assert.ok(uid);
 const owned='studioUsers/'+uid+'/';
 const writes=[
  write('usernames/'+username,{uid},['createdAt']),
  write(owned+'profile/account',{username,firstName:artist,lastName:'Fixture',artistName:artist,email:username+'@example.test',phone:'',plan:'starter'},['createdAt','updatedAt']),
  write(owned+'access/membership',{decision:'approved',plan:'starter',subscription:'active',expiresAt:new Date(Date.now()+86400000)}),
  write(owned+'artistNetwork/profile',{alias}),write('artistNetworkOwners/'+alias,{uid}),write('artistNetworkArtists/'+alias,{displayName:artist},['createdAt','updatedAt']),
  write('artistNetworkPosts/'+(username==='hub-alpha'?'P1234567890123456789':'Q1234567890123456789'),{alias,displayName:artist,body:'Emulator-only introduction'},['createdAt']),
  write(owned+'vocalV2/V1234567890123456789',{schema:2,kind:'session',name:artist+' session',payload:'{}'},['createdAt'])
 ];
 const response=await fetch(root+':commit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({writes})});assert.equal(response.status,200,await response.text());
 console.log(username,'local fixture seeded');
}
