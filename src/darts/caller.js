import {turnSum} from './game.js'

export function finishCall(run,side){
  if(run.set&&run.legs[side]+1<run.set)return 'leg'
  if(run.score[side]+1===run.target)return 'match'
  return run.set?'set':'leg'
}

export function visitCall(game,finish='match'){
  if(game.bust)return 0
  if(game.over&&Number(game.mode))return finish
  return game.turn.length===3?turnSum(game):null
}

export function voiceEnabled(){
  try{return localStorage.getItem('hit.darts.caller')!=='off'}catch{return true}
}
