import assert from 'node:assert/strict';
import {makeVehicleAudio} from '../../v2/vehicle_audio.js';
const events={},handlers={},param=()=>({value:0,setTargetAtTime(){}});let enabled=true,created=0;
globalThis.document={hidden:false,getElementById:()=>({classList:{contains:()=>enabled},addEventListener:(k,f)=>handlers[k]=f})};
globalThis.addEventListener=(k,f)=>(events[k]||=[]).push(f);
class Audio {constructor(){created++;this.state='running';this.currentTime=0;this.destination={};}createGain(){return {gain:param(),connect(){}};}createBiquadFilter(){return {frequency:param(),Q:param(),connect(){}};}createPeriodicWave(){return {};}createOscillator(){return {frequency:param(),setPeriodicWave(){},connect(){},start(){},stop(){}};}resume(){this.state='running';}suspend(){this.state='suspended';}close(){this.state='closed';}}
globalThis.window={AudioContext:Audio};
const drive={vehicle:'bike',carModelId:'lambo',S:{on:true,v:10}},ctx={getMode:()=> 'drive',vehicleEnergy:{state:()=>({amount:80}),busy:()=>false},onFrame:[]},audio=makeVehicleAudio(ctx,drive),send=(type,code,tagName='BODY')=>events[type].forEach(f=>f({type,code,target:{tagName}}));
send('keydown','KeyW');assert.equal(created,0,'4键电动车不得发出保留车模的V12声音');assert.equal(audio.state().active,false);
drive.vehicle='car';send('keydown','KeyW');ctx.onFrame[0](.2);assert.equal(created,1);assert.equal(audio.state().active,true);assert(audio.state().rpm>850);
send('keydown','KeyW');assert.equal(created,1,'不重复创建音频上下文');send('keyup','KeyW','INPUT');assert.equal(audio.state().throttle,false);
enabled=false;ctx.onFrame[0](5);assert.equal(audio.state().active,false);assert.equal(audio.state().context,'suspended');
enabled=true;send('keydown','KeyW');assert.equal(audio.state().active,true);document.hidden=true;ctx.onFrame[0](5);assert.equal(audio.state().active,false);document.hidden=false;
drive.carModelId='evmini';send('keydown','KeyW');assert.equal(audio.state().active,false);drive.carModelId='lambo';send('keydown','KeyW');events.pagehide.forEach(f=>f());send('keydown','KeyW');assert.equal(created,2,'返回页面后能重新创建已关闭的上下文');
console.log(JSON.stringify({bikeNoV12:true,throttleRPM:true,reuseContext:true,typingKeyup:true,muteSuspend:true,hiddenMute:true,evSilent:true,returnRecovery:true}));
