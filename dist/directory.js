// Public groups and available roles only. No identities or individual records.
window.qudsTeams=Object.freeze(Array.from({length:12},(_,i)=>Object.freeze({
  team:i+1,section:1+Math.floor(i/6),roles:Object.freeze(i===5?[5,2,3,4]:[0,1,2,3,4])
})));
