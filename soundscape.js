import tour from './score.js?worker&url'
import vigil from './vigil-score.js?worker&url'
import flight from './wind.js?worker&url'
const workerURLs={score:tour,'vigil-score':vigil,wind:flight,explore:tour}
// Live mix. The transport belongs to the camera, including during a seek,
// a slow shader compile or a transition to self-directed exploration.
import * as T from 'three'
import {ambience} from './foley.js'

export function cueName(nav){
 if(nav.modeName==='Vigil')return 'vigil-score'
 if(nav.modeName==='Tour')return 'score'
 if(nav.modeName==='Broom'&&!nav.manual)return 'wind'
 return 'explore'
}
export function phaseError(seconds,audioTime,start,duration){
 const apart=seconds-(audioTime-start)
 return apart-duration*Math.round(apart/duration)
}

export function mix(ctx,nav,button){
 const waves=button.querySelector('path:last-child'),cache=new Map()
 let listening=false,listener,effects,music,current='',epoch=0
 let preference=sessionStorage.getItem('highlandsSound')
 const audio=()=>listener.context
 function prepare(name){
   if(cache.has(name))return
   cache.set(name,null)
   const url=new URL(workerURLs[name],import.meta.url)
   if(name==='explore')url.searchParams.set('explore','1')
   const worker=new Worker(url,{type:'module'})
   worker.onmessage=({data})=>{
     cache.set(name,data)
     if(current===name&&listening)cue()
   }
   worker.onerror=()=>{cache.delete(name);button.title='Score unavailable. Press B to retry.'}
 }
 function fade(){
   if(!music)return
   const old=music
   music=null
   const t=audio().currentTime,gain=old.gain.gain
   gain.cancelScheduledValues(t)
   gain.setTargetAtTime(0,t,.021)
   setTimeout(()=>{
     if(old.isPlaying)old.stop()
     old.gain.disconnect()
   },150)
 }
 function cue(){
   if(!listening||ctx.exporting)return
   const name=cueName(nav)
   current=name
   fade()
   effects.setEnabled(!nav.paused)
   if(nav.paused)return
   prepare(name)
   let buffer=cache.get(name)
   if(!buffer)return
   if(buffer.left){
     const {left,right,rate}=buffer
     buffer=audio().createBuffer(2,left.length,rate)
     buffer.copyToChannel(left,0);buffer.copyToChannel(right,1)
     cache.set(name,buffer)
   }
   music=new T.Audio(listener)
   music.setBuffer(buffer);music.setLoop(true)
   music.offset=name==='explore'?0:nav.seconds%buffer.duration
   const t=audio().currentTime
   music.gain.gain.setValueAtTime(0,t)
   music.gain.gain.setTargetAtTime(name==='explore'?.21:.52,t,.046)
   epoch=t-music.offset
   music.play()
 }
 function control(on){
   listening=on
   if(on){
     if(!listener){
       listener=new T.AudioListener()
       ctx.camera.add(listener)
       effects=ambience(ctx,listener)
     }
     audio().resume().catch(()=>control(false))
     cue()
   }else{
     fade()
     effects?.setEnabled(false)
   }
   button.setAttribute('aria-label',on?'Mute music and effects':'Play music and effects')
   button.setAttribute('aria-pressed',String(on))
   button.title=(on?'Mute':'Play')+' music and effects (B)'
   waves.setAttribute('d',on?'M16 8q4 4 0 8m3-11q7 7 0 14':'m17 10 5 5m0-5-5 5')
 }
 function toggle(){
   if(ctx.exporting)return
   preference=listening?'off':'on'
   sessionStorage.setItem('highlandsSound',preference)
   control(!listening)
 }
 function unlock(event){
   if(event.metaKey||event.ctrlKey||event.altKey||event.repeat||ctx.exporting)return
   if(event.code==='KeyB'||button.contains(event.target))return
   if(!listening&&preference!=='off')control(true)
   else if(listening&&audio().state!=='running')audio().resume()
 }
 button.onclick=toggle
 window.addEventListener('keydown',e=>{
   if(e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggle()
   else unlock(e)
 })
 window.addEventListener('pointerdown',unlock)
 window.addEventListener('pointerup',unlock)
 ctx.onTour=cue
 ctx.trackChanged=()=>{if(listening&&current!==cueName(nav))cue()}
 if(preference!=='off')prepare(cueName(nav))
 return {
   hold(){fade();effects?.setEnabled(false)},
   resume:cue,
   update(dt){
     if(!listening||ctx.exporting||nav.paused)return
     effects.update(dt,nav.modeName,nav.index,nav.manual)
     if(current!==cueName(nav)){cue();return}
     if(!music||current==='explore'||audio().state!=='running')return
     const drift=phaseError(nav.seconds,audio().currentTime,epoch,music.buffer.duration)
     // Re-anchor after a stall, crossfading through a short release. Small
     // hardware/output latencies must not cause repeated restarts.
     if(Math.abs(drift)>.135)cue()
   }
 }
}
