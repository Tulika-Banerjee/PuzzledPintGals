import { alphabet, clueRuns, countryFeedback, crosswordEntries, encode, letters, mastermindScore,
  normal, pathIsValid, snakesValid, waffleStart, wordleScore } from './rules.js';
import { songPlayer } from './song-player.js';
import { artistKey, catalogFields, searchArtistCatalog } from './artist-catalog.js';
import { calendarCue } from '../calendar-sound.js';
import { puzzlePicker } from './puzzle-picker.js';
import { mountAirDraw } from './air-draw.js';

function h(tag, className, text) {
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
}
function btn(text, action, className='btn') {
  const el=h('button',className,text);
  el.type='button';
  el.onclick=action;
  return el;
}
function instructions(text){return h('p','puzzle-instructions',text);}
function puzzleVignette(kind,count){
  const art=h('div','puzzle-vignette '+kind);
  art.setAttribute('aria-hidden','true');
  for(let i=1;i<=count;i++){
    const piece=h('span');
    piece.style.setProperty('--piece',i);
    art.append(piece);
  }
  return art;
}
function status(){
  const el=h('p','msg puzzle-status');
  el.setAttribute('role','status');
  return el;
}
function field(label, onSubmit, submit='Guess'){
  const form=h('form','row puzzle-field');
  const input=h('input');
  input.setAttribute('aria-label',label);
  input.placeholder=label;
  input.autocomplete='off';
  input.spellcheck=false;
  const action=h('button','btn',submit);
  action.type='submit';
  form.onsubmit=event=>{event.preventDefault();onSubmit(input.value,input);};
  form.append(input,action);
  return {form,input};
}
function chooseBox(cols, className=''){
  const el=h('div','custom-grid '+className);
  el.style.setProperty('--cols',cols);
  return el;
}
function cellName(i,cols){return 'Row '+(Math.floor(i/cols)+1)+', column '+(i%cols+1);}
function pressState(button, active){button.setAttribute('aria-pressed',String(active));}
const loadGame=(d,fallback)=>d.progress?.read('game',fallback)??fallback;
const saveGame=(d,state)=>{
  d.progress?.write('game',state);
  d.onReviewState?.(state);
};
const shuffled = items => {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
};

const assets=new Map();
const readAsset=(name,parse)=>{
  if(!assets.has(name)){
    assets.set(name,fetch(new URL(name,import.meta.url)).then(response=>{
      if(!response.ok)throw new Error('Puzzle data could not be loaded.');
      return parse(response);
    }).catch(error=>{assets.delete(name);throw error;}));
  }
  return assets.get(name);
};
const dictionary=(name='english-4-5.txt')=>readAsset(name,async response=>new Set((await response.text()).trim().split(/\s+/)));
function withAsset(el,loader,render){
  const pending=status();
  el.append(pending);
  const load=()=>{
    pending.textContent='Loading puzzle data…';
    loader().then(data=>{
      if(!pending.isConnected)return;
      pending.remove();render(data);
    }).catch(()=>{
      pending.textContent='Puzzle data could not be loaded. ';
      pending.append(btn('Retry',load,'btn ghost'));
    });
  };
  load();
}

function wordle(el,d,done){
  if(d.illustration==='climbing-wall')el.append(puzzleVignette('climbing-wall',6));
  if(d.chatPreview){
    const chat=h('div','savani-chat');
    chat.setAttribute('aria-hidden','true');
    for(const line of d.chatPreview)chat.append(h('span',null,line));
    el.append(chat);
  }
  el.append(instructions('Guess the five-letter word in six tries. Green is correct, yellow is in another position, and gray is absent.'));
  withAsset(el,dictionary,valid=>{
    const board=h('div','wordle-board'),keys=h('div','kb'),message=status();
    const statusPower={absent:1,present:2,correct:3},keysByLetter=new Map();
    const rows=Array.from({length:6},()=>{
      const row=h('div','wr');
      for(let i=0;i<5;i++)row.append(h('span','t'));
      board.append(row);
      return [...row.children];
    });
    const guesses=loadGame(d,[]);
    let guess='',round=guesses.length,over=false;
    function paint(){rows[round].forEach((tile,i)=>tile.textContent=guess[i]||'');}
    function score(index,word,feedback){
      rows[index].forEach((tile,i)=>{
        const result=feedback[i],keyboard=keysByLetter.get(word[i]);
        tile.textContent=word[i];tile.dataset.score=result;
        tile.setAttribute('aria-label',word[i]+', '+result);
        if(statusPower[result]>(statusPower[keyboard.dataset.score]||0))keyboard.dataset.score=result;
      });
    }
    function lose(){
      over=true;message.textContent='Out of guesses. The word was '+d.word+'.';
      el.append(btn('Try again',()=>{saveGame(d,[]);el.replaceChildren();wordle(el,d,done);},'btn ghost'));
    }
    function key(letter){
      if(over)return;
      if(letter==='DELETE'){guess=guess.slice(0,-1);paint();return;}
      if(letter!=='ENTER'){if(guess.length<5)guess+=letter;paint();return;}
      if(guess.length!==5 || !valid.has(guess)){message.textContent='Enter a five-letter English word.';return;}
      d.scoring?.attempt();
      const feedback=wordleScore(d.word,guess);
      score(round,guess,feedback);guesses.push(guess);saveGame(d,guesses);
      if(guess===d.word){over=true;done();return;}
      round++;
      const summary=feedback.map((result,i)=>guess[i]+' '+result).join(', ');
      guess='';
      if(round===6)lose();
      else message.textContent=summary+'. '+(6-round)+' attempts left.';
    }
    for(const line of [[...'QWERTYUIOP'],[...'ASDFGHJKL'],['ENTER',...'ZXCVBNM','DELETE']]){
      const row=h('div','kr');
      for(const letter of line){
        const button=btn(letter==='DELETE'?'Delete':letter==='ENTER'?'Enter':letter,()=>key(letter),'k'+(letter.length>1?' w':''));
        keysByLetter.set(letter,button);row.append(button);
      }
      keys.append(row);
    }
    if(!d.reviewOnly)document.onkeydown=event=>{
      if(!el.isConnected||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName))return;
      const letter=event.key==='Backspace'?'DELETE':event.key.toUpperCase();
      if(event.target.closest('button')&&letter==='ENTER')return;
      if(letter==='ENTER'||letter==='DELETE'||/^[A-Z]$/.test(letter)){
        if(event.isTrusted&&!over)d.scoring?.begin();
        event.preventDefault();key(letter);
      }
    };
    el.append(board,keys,message);
    guesses.forEach((word,i)=>score(i,word,wordleScore(d.word,word)));
    if(guesses.includes(d.word)){over=true;message.textContent='Solved in '+round+(round===1?' guess.':' guesses.');}
    else if(round===6)lose();
    else if(round)message.textContent=(6-round)+' attempts left.';
  });
}

function connections(el,d,done){
  const tray=h('div','cg'),solved=h('div'),bar=h('div','row'),message=status();
  const progress=loadGame(d,{ groups:[], misses:0 });
  const selected=new Set(),solvedGroups=new Set(progress.groups);
  const colors=['#f3d785','#bbd6ac','#b8d4f0','#dac5eb'];
  let order=shuffled(d.groups.flatMap((group,i)=>solvedGroups.has(i)?[]:group.words)),misses=progress.misses;
  const cards=new Map(order.map(word=>[word,btn(word,()=>{
    if(selected.has(word))selected.delete(word);
    else if(selected.size<4)selected.add(word);
    else {message.textContent='Deselect a tile before adding another.';return;}
    repaint();
  },'cw')]));
  function repaint(){
    for(const [word,card] of cards){
      card.classList.toggle('on',selected.has(word));
      pressState(card,selected.has(word));
    }
  }
  function addGroup(group,index){
    const row=h('div','gr');
    row.style.background=colors[index];
    row.append(h('b',null,group.name),h('span',null,group.words.join(', ')));
    if(group.explanation)row.append(h('small','connection-explanation',group.explanation));
    solved.append(row);
  }
  function renderWords(){tray.replaceChildren(...order.map(word=>cards.get(word)));repaint();}
  const remainingGroups=()=>d.groups.map((group,index)=>({group,index})).filter(({index})=>!solvedGroups.has(index));
  function remember(){saveGame(d,{groups:[...solvedGroups],misses});}
  function lose(){
    message.textContent='Out of mistakes. Here are the remaining groups.';
    remainingGroups().forEach(({group,index})=>addGroup(group,index));
    tray.replaceChildren();bar.replaceChildren(btn('Try again',()=>{
      saveGame(d,{groups:[],misses:0});el.replaceChildren();connections(el,d,done);
    },'btn ghost'));
  }
  function submit(){
    if(selected.size!==4){message.textContent='Select exactly four tiles.';return;}
    const remaining=remainingGroups();
    const match=remaining.find(({group})=>group.words.every(word=>selected.has(word)));
    d.scoring?.attempt(!match);
    if(match){
      solvedGroups.add(match.index);addGroup(match.group,match.index);
      remember();
      order=order.filter(word=>!selected.has(word));selected.clear();renderWords();
      calendarCue('match');
      if(solvedGroups.size===4){
        tray.remove();
        message.textContent='All four connections found!';
        done({reviewActions:bar,result:d.groups.some(group=>group.explanation)?solved:undefined});
      }else message.textContent='Group found. '+(4-misses)+' mistakes left.';
      return;
    }
    misses++;remember();
    if(misses===4){
      lose();
      return;
    }
    const oneAway=remaining.some(({group})=>group.words.filter(word=>selected.has(word)).length===3);
    message.textContent=(oneAway?'One away! ':'Those don’t form a group. ')+(4-misses)+' mistakes left.';
  }
  bar.append(btn('Submit',submit),btn('Shuffle',()=>{order=shuffled(order);renderWords();},'btn ghost'),
    btn('Deselect',()=>{selected.clear();repaint();},'btn ghost'));
  solvedGroups.forEach(index=>addGroup(d.groups[index],index));
  renderWords();
  if(misses===4)lose();
  else if(misses||solvedGroups.size)message.textContent=(4-misses)+' mistakes left.';
  el.append(instructions('Find four groups of four. You can make up to four mistakes.'),solved,tray,bar,message);
}

function crossword(el,d,done){
  const width=d.grid[0].length,entries=crosswordEntries(d.grid),board=chooseBox(width,'personal-crossword'),message=status();
  const cells=new Map(),numbering=new Map(entries.map(entry=>[entry.cells[0],entry.number]));
  const answers=loadGame(d,{});
  let axis='Across';
  const mode=btn('Typing: Across',()=>{axis=axis==='Across'?'Down':'Across';mode.textContent='Typing: '+axis;},'btn ghost');
  letters(d.grid).forEach((letter,i)=>{
    const tile=h('div','cross-tile'+(letter==='#'?' cross-block':''));
    if(letter!=='#'){
      const input=h('input');
      input.value=answers[i]??'';
      input.setAttribute('aria-label',cellName(i,width));input.autocomplete='off';input.autocapitalize='characters';
      input.maxLength=1;input.spellcheck=false;
      input.onfocus=()=>input.select();
      const nextCell=step=>{
        const entry=entries.find(e=>e.axis===axis&&e.cells.includes(i));
        cells.get(entry?.cells[entry.cells.indexOf(i)+step])?.focus();
      };
      input.oninput=()=>{
        input.value=input.value.toUpperCase().replace(/[^A-Z]/g,'').slice(-1);
        answers[i]=input.value;saveGame(d,answers);
        tile.classList.remove('incorrect');
        if(input.value)nextCell(1);
      };
      input.onkeydown=event=>{
        const deltas={ArrowUp:-width,ArrowDown:width,ArrowLeft:-1,ArrowRight:1};
        if(event.key in deltas){
          event.preventDefault();
          const offset=deltas[event.key];
          if(Math.abs(offset)===1&&Math.floor((i+offset)/width)!==Math.floor(i/width))return;
          cells.get(i+offset)?.focus();
        }else if(event.key==='Backspace'&&!input.value)nextCell(-1);
      };
      if(numbering.has(i))tile.append(h('small',null,numbering.get(i)));
      cells.set(i,input);tile.append(input);
    }
    board.append(tile);
  });
  const clues=h('div','cross-clues');
  for(const direction of ['Across','Down']){
    const section=h('section');
    section.append(h('h3',null,direction));
    for(const entry of entries.filter(e=>e.axis===direction)){
      const clue=d.clues[entry.word]??d.clues[entry.number+direction[0]];
      section.append(btn(entry.number+'. '+(d.t==='cryptic'?clue.toLowerCase():clue),()=>{
        axis=direction;mode.textContent='Typing: '+axis;cells.get(entry.cells[0]).focus();
      },'cross-clue'));
    }
    clues.append(section);
  }
  const check=btn('Check crossword',()=>{
    const correct=letters(d.grid),wrong=[...cells].filter(([i,input])=>input.value!==correct[i]);
    if([...cells.values()].every(input=>input.value))d.scoring?.attempt(Boolean(wrong.length));
    for(const [i,input] of cells)input.parentNode.classList.toggle('incorrect',input.value!==''&&input.value!==correct[i]);
    if(!wrong.length)done();
    else message.textContent=wrong.length+' square'+(wrong.length===1?' still needs':'s still need')+' attention.';
  });
  const bar=h('div','row');bar.append(mode,check);
  el.append(instructions(d.t==='cryptic'?'Each clue combines a definition and wordplay. Tap a clue to jump to its answer.':'Use the Across and Down clues to fill the grid. Tap a clue to jump to its answer.'),
    board,bar,clues,message);
}

function semantle(el,d,done){
  const ranked=d.ranked||[];
  const scores=new Map(d.vocabulary
    ? d.vocabulary.flatMap((tier,index)=>tier.map((word,i)=>[normal(word),{word,score:[96,84,70,55,36,15][index]-Math.min(i,12)}]))
    : ranked.slice(1).map((word,i)=>[normal(word),{word,score:Math.round(100*(ranked.length-i-1)/ranked.length)}]));
  const answers=[d.answer??ranked[0],...(d.answers||[])].map(normal);
  const starter=[...scores.values()].filter(({word,score})=>!answers.includes(normal(word))&&Number.isFinite(score))
    .sort((a,b)=>Math.abs(a.score-50)-Math.abs(b.score-50))[0];
  const guesses=new Map(loadGame(d,[])),results=h('ol','semantic-scores'),message=status();
  function scoreRow({word,score},element='li'){
    const item=h(element),meter=h('meter');
    meter.max=100;meter.value=score;meter.setAttribute('aria-label',word+' closeness: '+score+' out of 100');
    item.append(h('span',null,word),meter,h('strong',null,score+'/100'));
    return item;
  }
  function paint(){
    results.replaceChildren(...[...guesses.values()].sort((a,b)=>b.score-a.score).map(guess=>scoreRow(guess)));
  }
  const {form}=field('Type a word or phrase',(value,input)=>{
    const key=normal(value);
    if(!key)return;
    if(answers.includes(key)){d.scoring?.attempt();done({submittedAnswer:value.trim()});return;}
    if(starter&&key===normal(starter.word)){message.textContent='That’s your starting clue. Try a related word.';return;}
    if(guesses.has(key)){message.textContent='You already tried that guess.';return;}
    const score=scores.get(key)?.score;
    if(score===undefined){message.textContent='Outside this puzzle’s curated vocabulary. Try a related term or take a hint.';return;}
    d.scoring?.attempt();
    guesses.set(key,{word:value.trim(),score});input.select();
    saveGame(d,[...guesses]);paint();
    message.textContent=score>=80?'Very warm.':score>=50?'Getting warmer.':'A cooler connection.';
  });
  paint();
  el.append(instructions('Find the secret word or phrase. Each guess in this puzzle’s curated vocabulary gets a score. Higher means closer.'));
  if(starter){
    const clue=h('div','semantic-starter');
    clue.append(h('span','semantic-starter-label','Starting clue'),scoreRow(starter,'div'));
    el.append(clue);
  }
  el.append(form,message,results);
}

function scramble(el,d,done){
  const letters=Array.from(d.answer,(label,id)=>({label,id}));
  const saved=loadGame(d,null);
  let rack,slots;
  const tray=h('div','wr scramble-tray'),board=h('div','wr scramble-slots'),message=status();
  for(const row of [tray,board])row.style.setProperty('--scramble-count',letters.length);
  function reset(){
    rack=shuffled(letters);
    if(rack.map(x=>x.label).join('')===d.answer)rack.push(rack.shift());
    slots=Array(letters.length).fill(null);draw();
  }
  function chip(data,click){
    const button=btn(data.label,click,'t tile');
    button.draggable=true;
    button.ondragstart=event=>{event.dataTransfer.setData('text/plain',String(data.id));event.dataTransfer.effectAllowed='move';};
    return button;
  }
  function draw(){
    saveGame(d,{answer:d.answer,rack:rack.map(letter=>letter.id),slots:slots.map(letter=>letter?.id??null)});
    tray.replaceChildren();
    for(const data of rack.filter(data=>!slots.includes(data))){
      tray.append(chip(data,()=>{const free=slots.indexOf(null);if(free>=0){slots[free]=data;draw();board.children[free].focus();}}));
    }
    board.replaceChildren(...slots.map((data,i)=>{
      const clear=()=>{if(data){slots[i]=null;draw();tray.querySelector('button')?.focus();}};
      const slot=data?chip(data,clear):btn('·',clear,'t');
      slot.setAttribute('aria-label','Slot '+(i+1)+': '+(data?.label||'empty'));
      slot.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move';};
      slot.ondrop=e=>{
        e.preventDefault();
        const raw=e.dataTransfer.getData('text/plain');
        if(!/^\d+$/.test(raw))return;
        const item=letters[Number(raw)];
        if(!item)return;
        const from=slots.indexOf(item);
        if(from===i)return;
        if(from>=0)slots[from]=slots[i];
        slots[i]=item;draw();
      };
      return slot;
    }));
  }
  const actions=h('div','row');
  actions.append(btn('Check answer',()=>{
    if(slots.includes(null)){message.textContent='Fill every slot first.';return;}
    const correct=slots.map(x=>x.label).join('')===d.answer;
    d.scoring?.attempt(!correct);
    if(correct)done();
    else message.textContent='That arrangement isn’t quite right. Try another order.';
  }),btn('Shuffle again',()=>{reset();message.textContent='Letters shuffled.';},'btn ghost'));
  if(saved?.rack?.length===letters.length&&saved.slots?.length===letters.length&&(saved.answer??d.answer)===d.answer){
    rack=saved.rack.map(i=>letters[i]);slots=saved.slots.map(i=>i===null?null:letters[i]);draw();
  }else reset();
  el.append(instructions('Drag letters into the slots, or tap letters to place them in order. Tap a placed letter to return it. Then check your answer.'));
  if(d.illustration==='priya-snack-board'){
    const trayArt=h('div','priya-snack-board');
    trayArt.setAttribute('role','img');
    trayArt.setAttribute('aria-label','A wooden board with berries, cheese, crackers, and olives');
    for(const snack of ['berries','cheese','crackers','olives'])trayArt.append(h('i','snack-'+snack));
    el.append(trayArt);
  }
  if(d.illustration==='spice-tray')el.append(kitchenPlate('spice-tray'));
  if(d.illustration==='atlanta-skyline'){
    const skyline=puzzleVignette('atlanta-skyline',5);
    skyline.style.setProperty('--visible-buildings',5);
    el.append(skyline);
  }
  if(d.clue)el.append(instructions(d.clue));
  el.append(board,tray,actions,message);
}

function kitchenPlate(kind){
  const art=h('div','savani-kitchen-art '+kind);
  art.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)art.append(h('span'));
  return art;
}

function whoAmI(el,d,done){
  const clues=h('ol','case-file'),message=status();
  let revealed=0;
  function reveal(){
    clues.append(h('li',null,d.hints[revealed++]));
    next.disabled=revealed===d.hints.length;
    message.textContent=revealed+' of '+d.hints.length+' clues open.';
    saveGame(d,revealed);
  }
  const next=btn('Open next clue',()=>{d.scoring?.hint();reveal();},'btn ghost');
  const {form}=field(d.guessLabel||'Your guess',value=>{
    const guess=normal(value),correct=[d.answer,...(d.alt||[])].some(answer=>normal(answer)===guess);
    if(guess)d.scoring?.attempt(!correct);
    if(correct)done({submittedAnswer:value.trim()});
    else message.textContent='That guess doesn’t fit the clues yet.';
  });
  const previouslyRevealed=loadGame(d,1);
  while(revealed<previouslyRevealed)reveal();
  el.append(instructions(d.instructions||'Open as many clues as you need to identify who or what the cards describe.'),clues,next,form,message);
}

function spotle(el,d,done){
  const mystery=d.artists.find(([name])=>artistKey(name)===artistKey(d.answer));
  const columns=d.artistColumns||['Group','Birth country','Birth year','Group debut','Selected solo project'];
  const roster=[...d.artists].sort((a,b)=>a[0].localeCompare(b[0]));
  const ids=new Map(roster.flatMap(artist=>[artist[0],...artist[1]].map(name=>[artistKey(name),artist])));
  const comparisons={
    match:{symbol:'✓',label:'Match'},
    different:{symbol:'×',label:'Different'},
    later:{symbol:'↑',label:'Later year',description:'The mystery year is later'},
    earlier:{symbol:'↓',label:'Earlier year',description:'The mystery year is earlier'},
    unknown:{symbol:'—',label:'No comparison'},
  };
  const saved=loadGame(d,[]),seen=new Set(),history=h('ol','guess-history artist-history'),message=status();
  const legend=h('ul','artist-comparison-key');
  legend.setAttribute('aria-label','Spotle comparison key');
  legend.hidden=true;
  for(const [state,{symbol,label}] of Object.entries(comparisons)){
    const item=h('li');
    item.dataset.artistComparison=state;
    const mark=h('span','artist-comparison-mark',symbol);
    mark.setAttribute('aria-hidden','true');
    item.append(mark,label);
    legend.append(item);
  }
  history.setAttribute('role','list');
  history.setAttribute('aria-label','Artist guesses, newest first');
  history.setAttribute('aria-live','polite');
  history.tabIndex=0;
  let selection=null,busy=false;
  function suggest(){
    const query=artistKey(input.value);
    return roster.filter(artist=>[artist[0],...artist[1]].some(name=>artistKey(name).includes(query)))
      .map(artist=>({artist,key:artistKey(artist[0]),label:artist[0]}));
  }
  function paint({artist,key}){
    seen.add(key);
    const result=h('li','artist-result');
    const clues=h('dl','artist-comparison');
    clues.style.setProperty('--artist-columns',Math.min(columns.length,4));
    for(const [i,label] of columns.entries()){
      const value=artist[i+2],expected=mystery[i+2];
      let state='unknown';
      if(value!=null&&expected!=null){
        const same=typeof value==='number'?value===expected:artistKey(value)===artistKey(expected);
        if(same)state='match';
        else if(typeof value==='number')state=value<expected?'later':'earlier';
        else state='different';
      }
      const {symbol,label:feedback,description}=comparisons[state];
      const tile=h('div','artist-comparison-tile');
      tile.dataset.artistComparison=state;
      const detail=h('dd',null,value??'');
      const mark=h('span','artist-comparison-mark',symbol);
      mark.setAttribute('aria-hidden','true');
      detail.append(mark,h('span','artist-comparison-description',value==null?'No data':', '+(description||feedback)));
      tile.append(h('dt',null,label),detail);
      clues.append(tile);
    }
    result.append(h('h3',null,artist[0]),clues);
    history.prepend(result);
    legend.hidden=false;
  }
  function record(option){
    const {artist,key}=option;
    if(artist===mystery){d.scoring?.attempt();done({submittedAnswer:d.answer||mystery});return;}
    if(seen.has(key)){message.textContent='You already guessed '+artist[0]+'.';return;}
    d.scoring?.attempt();
    paint(option);saved.push({artist,key});saveGame(d,saved);
    history.scrollTop=0;
    message.textContent='';
    input.select();
    picker.close();
  }
  const {form,input}=field('Artist or stage name',async (value)=>{
    const query=value.trim(),key=artistKey(query);
    if(!key){message.textContent='Enter an artist’s name first.';return;}
    if(busy)return;
    picker.close();
    const direct=ids.get(key);
    if(selection&&selection.artist[0]===query){record(selection);return;}
    if(direct){record({artist:direct,key:artistKey(direct[0])});return;}
    busy=true;
    message.textContent='Searching artist catalogs…';
    try{
      const artists=await searchArtistCatalog(query);
      if(!el.isConnected||input.value.trim()!==query)return;
      const matches=artists.map(artist=>{
        const row=ids.get(artistKey(artist.name))||catalogFields(artist,columns);
        return {artist:row,key:artist.id,label:row[0],detail:artist.disambiguation||artist['begin-area']?.name||artist.type};
      });
      const exact=matches.filter(option=>artistKey(option.artist[0])===key);
      if(exact.length===1){record(exact[0]);return;}
      input.focus();
      picker.show(exact.length?exact:matches);
      message.textContent=matches.length?'Choose the artist you meant, then press Guess.':'No artists found. Try a fuller name.';
    }catch{
      if(el.isConnected)message.textContent='The online catalog is unavailable. You can still guess artists from the suggestions.';
    }finally{
      busy=false;
    }
  });
  input.oninput=()=>{selection=null;};
  const picker=puzzlePicker(input,{
    label:'Artist suggestions',toggleLabel:'Show artist suggestions',options:suggest,
    onPick:option=>{selection=option;input.value=option.label;},openOnFocus:()=>!selection&&!busy,
  });
  form.classList.add('puzzle-combobox-field');
  form.prepend(picker.root);
  saved.forEach(paint);
  el.append(instructions(d.artistInstructions||'Identify the mystery performer. Compare group, birth country and year, group debut, and a solo project clue.'),
    form,h('p','artist-catalog-note','Search for any artist by name.'),message,legend,history);
}

const strandsColors=['#c6e0f5','#edc7e5','#dce9b1','#d6caef','#f7c5a4','#b5e2d9','#dd8da8'];

export function colorStrandsWord(cells,list,word,index,spangram=false){
  const name=word+(spangram?' (spangram)':'');
  const color=spangram?'#f5d777':strandsColors[index]||`hsl(${(index*137.5)%360} 58% 83%)`;
  const label=h('li','strands-word',name);
  label.style.setProperty('--strands-word-color',color);
  for(const cell of cells){
    cell.dataset.strandsWord=word;
    cell.style.setProperty('--strands-word-color',color);
    cell.setAttribute('aria-label',(cell.getAttribute('aria-label')||cell.textContent)+', '+name+' found');
  }
  list.append(label);
}

function wordPaths(el,d,done){
  const width=d.grid[0].length,flat=letters(d.grid),straight=d.t==='mysterysearch';
  const board=chooseBox(width,'path-board'),progress=h('p','puzzle-progress'),message=status();
  const names=Object.keys(d.paths),themeWords=names.filter(word=>word!==d.spangram);
  const foundList=straight?null:h('ul','strands-words');
  foundList?.setAttribute('aria-label','Found words');
  const found=new Set(),used=new Set();
  let selected=[],pointer=null;
  const cells=flat.map((letter,i)=>{
    const tile=btn(letter,event=>{if(event.detail===0)pick(i);},'strands-cell path-cell');
    tile.dataset.cell=i;
    tile.setAttribute('aria-label',cellName(i,width)+': '+letter);
    return tile;
  });
  function paint(){
    cells.forEach((cell,i)=>{
      cell.classList.toggle('found',used.has(i));
      cell.classList.toggle('selected',selected.includes(i));
      pressState(cell,selected.includes(i));
      cell.disabled=used.has(i);
    });
  }
  function pick(i){
    if(used.has(i)||selected.at(-1)===i)return;
    if(selected.at(-2)===i){selected.pop();paint();return;}
    const candidate=[...selected,i];
    if(!pathIsValid(candidate,width,straight)){message.textContent=straight?'Follow a single straight line.':'Choose an unused neighboring square.';return;}
    selected=candidate;message.textContent='';paint();
  }
  function trace(i){
    const last=selected.at(-1);
    if(!straight||last===undefined){pick(i);return;}
    const rows=Math.floor(i/width)-Math.floor(last/width);
    const cols=i%width-last%width;
    if(rows&&cols&&Math.abs(rows)!==Math.abs(cols)){pick(i);return;}
    const offset=Math.sign(rows)*width+Math.sign(cols);
    for(let step=1;step<=Math.max(Math.abs(rows),Math.abs(cols));step++){
      const cell=last+step*offset;
      pick(cell);
      if(selected.at(-1)!==cell)break;
    }
  }
  function updateProgress(){
    if(straight)board.style.setProperty('--spring',found.size/names.length);
    progress.textContent=straight?'Find: '+names.filter(word=>!found.has(word)).map(word=>d.displayWords?.[word]||word).join(' · '):
      found.size+' / '+names.length+' found';
  }
  function mark(word,path){
    const label=d.displayWords?.[word]||word,spangram=word===d.spangram;
    found.add(word);path.forEach(i=>used.add(i));
    if(foundList)colorStrandsWord(path.map(i=>cells[i]),foundList,label,themeWords.indexOf(word),spangram);
    return {label,spangram};
  }
  const answer=straight?field('Final hidden message',value=>{
    if(found.size!==names.length)return;
    const guess=normal(value),correct=guess===normal(d.answer);
    if(guess)d.scoring?.attempt(!correct);
    if(correct)done();
    else message.textContent='Read the unused squares left to right, starting with the top row.';
  },'Reveal memory'):null;
  if(answer)answer.form.hidden=true;
  const check=btn(straight?'Check selected word':'Check path',()=>{
    if(!selected.length){message.textContent='Select a path first.';return;}
    const last=selected.length-1;
    const match=Object.entries(d.paths).find(([word,path])=>!found.has(word)&&path.length===selected.length
      && (path.every((i,k)=>i===selected[k])||path.every((i,k)=>i===selected[last-k])));
    if(selected.length>1||match)d.scoring?.attempt(!match);
    if(!match){calendarCue('nudge');message.textContent='That path isn’t one of the hidden entries.';selected=[];paint();return;}
    const [word,path]=match;
    const {label,spangram}=mark(word,path);
    selected=[];paint();updateProgress();saveGame(d,[...found]);
    if(answer||found.size!==names.length)calendarCue('match');
    if(found.size!==names.length){
      message.textContent=straight?'Word found.':(spangram?'Spangram found: ':'Word found: ')+label+'.';
      return;
    }
    if(answer){
      answer.form.hidden=false;
      message.textContent='Read the unused squares from left to right, top to bottom.';
      answer.input.focus();
    }else done();
  });
  const controls=h('div','row');
  controls.append(check,btn('Clear path',()=>{selected=[];message.textContent='';paint();},'btn ghost'));
  const pointTile=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-cell]');
  board.onpointerdown=event=>{
    const tile=event.target.closest('[data-cell]');
    if(!tile||tile.disabled||event.button!==0||pointer)return;
    pointer={id:event.pointerId,first:Number(tile.dataset.cell),last:Number(tile.dataset.cell),moved:false};
    board.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  board.onpointermove=event=>{
    if(pointer?.id!==event.pointerId)return;
    const tile=pointTile(event.clientX,event.clientY);
    if(!tile||!board.contains(tile))return;
    const i=Number(tile.dataset.cell);
    if(i===pointer.last)return;
    if(!pointer.moved){selected=[];pick(pointer.first);pointer.moved=true;}
    trace(i);pointer.last=i;
  };
  board.onpointerup=event=>{
    if(pointer?.id!==event.pointerId)return;
    if(!pointer.moved)pick(pointer.first);
    pointer=null;
  };
  board.onpointercancel=()=>{pointer=null;};
  board.onlostpointercapture=()=>{pointer=null;};
  for(const word of loadGame(d,[]))if(d.paths[word])mark(word,d.paths[word]);
  if(answer&&found.size===names.length){
    answer.form.hidden=false;
    message.textContent='Read the unused squares from left to right, top to bottom.';
  }
  board.append(...cells);updateProgress();paint();
  if(d.illustration==='maharashtra-thali')el.append(kitchenPlate('maharashtra-thali'));
  if(d.illustration==='tamil-leaf')el.append(puzzleVignette('tamil-leaf',4));
  if(d.pathNote)el.append(h('p','puzzle-configuration-note',d.pathNote));
  el.append(instructions(d.pathInstructions||(straight
    ? 'Find the listed '+(d.searchWordKind||'songs')+' in straight lines. Drag or tap consecutive cells, then check. Read the leftover letters across the rows, from top to bottom.'
    : 'Find the theme words in neighboring cells, including diagonals. Drag or tap a path, then check it.'+
      (d.spangram?' The spangram reaches both side edges.':''))),
    progress);
  if(foundList)el.append(foundList);
  el.append(board,controls,message);
  if(answer)el.append(answer.form);
}

function queens(el,d,done){
  const n=d.regions.length;
  const {state,history}=loadGame(d,{state:Array(n*n).fill(''),history:[]});
  const cells=[],board=chooseBox(n,'snake-board'),message=status();
  const figure=d.figure||'snake';
  let marking=false;
  const mode=btn('Switch to mark-empty',()=>{
    marking=!marking;mode.textContent=marking?'Switch to place-'+figure:'Switch to mark-empty';
    message.textContent=marking?'Mark-empty mode.':'Place-'+figure+' mode.';
  },'btn ghost');
  function paint(i){
    const cell=cells[i],value=state[i];
    cell.replaceChildren();
    if(value===figure)cell.append(h('span','gold-'+figure,{snake:'S',crown:'♛',warrior:'✦',star:'✧'}[figure]));
    else if(value==='empty')cell.textContent='×';
    cell.dataset.state=value;
    cell.setAttribute('aria-label',cellName(i,n)+', region '+d.regions[Math.floor(i/n)][i%n]+', '+(value||'unmarked'));
  }
  function toggle(i,mode){
    history.push([i,state[i]]);
    state[i]=state[i]===mode?'':mode;
    paint(i);saveGame(d,{state,history});
  }
  letters(d.regions).forEach((region,i)=>{
    const cell=btn('',()=>toggle(i,marking?'empty':figure),'queen-square snake-cell');
    cell.dataset.region=region;
    cell.oncontextmenu=event=>{event.preventDefault();toggle(i,'empty');};
    cells.push(cell);paint(i);board.append(cell);
  });
  const actions=h('div','row');
  actions.append(mode,btn('Undo',()=>{
    const change=history.pop();if(!change){message.textContent='Nothing to undo.';return;}
    const [i,previous]=change;state[i]=previous;paint(i);saveGame(d,{state,history});message.textContent='Last move undone.';
  },'btn ghost'),btn('Check '+figure+'s',()=>{
    const pieces=state.flatMap((s,i)=>s===figure?[i]:[]),correct=snakesValid(pieces,d.regions);
    if(pieces.length===d.regions.length)d.scoring?.attempt(!correct);
    if(correct)done();
    else message.textContent='Check the rows, columns, regions, and diagonals. Pieces can’t touch.';
  }));
  el.append(instructions('Place one '+(d.figureLabel||'golden '+figure)+' in each row, column, and lettered region. Pieces can’t touch, even diagonally. Switch modes to mark empty squares, or right-click.'),board,actions,message);
}

function nonogram(el,d,done){
  const width=d.grid[0].length,height=d.grid.length,board=chooseBox(width+1,'personal-nonogram');
  board.style.setProperty('--nonogram-columns',width);
  const rowClues=d.grid.map(row=>clueRuns([...row])),colClues=Array.from({length:width},(_,x)=>clueRuns(d.grid.map(row=>row[x])));
  const state=loadGame(d,Array(width*height).fill('unknown')),cells=[],rowLabels=[],colLabels=[],message=status();
  let marking=false;
  const mode=btn('Switch to mark-empty',()=>{
    marking=!marking;mode.textContent=marking?'Switch to fill':'Switch to mark-empty';
  },'btn ghost');
  const clue=(counts,axis,index)=>{
    const label=h('span','pic-label',counts.join(' ')||'0');
    label.dataset.clue=counts.join(' ')||'0';
    label.setAttribute('aria-label',axis+' '+(index+1)+' clues: '+label.textContent);
    if(axis==='Column'&&width>10){
      label.classList.add('pic-column-clue');
      label.replaceChildren(...label.dataset.clue.split(' ').map(value=>h('span',null,value)));
    }
    return label;
  };
  function update(i,mark){
    state[i]=state[i]===mark?'unknown':mark;paint();saveGame(d,state);
  }
  function paint(){
    cells.forEach((cell,i)=>{
      cell.dataset.state=state[i];cell.textContent=state[i]==='empty'?'×':'';
      cell.setAttribute('aria-label',cellName(i,width)+': '+state[i]);
    });
    function lineState(label, values, counts, axis, index){
      const complete=values.every(x=>x!=='unknown')&&clueRuns(values.map(x=>x==='filled'?'1':'0')).join()===counts.join();
      label.classList.toggle('line-complete',complete);
      label.setAttribute('aria-label',axis+' '+(index+1)+' clues: '+label.dataset.clue+(complete?', complete':''));
    }
    rowLabels.forEach((label,r)=>lineState(label,state.slice(r*width,(r+1)*width),rowClues[r],'Row',r));
    colLabels.forEach((label,c)=>lineState(label,state.filter((_,i)=>i%width===c),colClues[c],'Column',c));
  }
  board.append(h('span','pic-label'));
  for(let c=0;c<width;c++){const label=clue(colClues[c],'Column',c);colLabels.push(label);board.append(label);}
  for(let r=0;r<height;r++){
    const label=clue(rowClues[r],'Row',r);rowLabels.push(label);board.append(label);
    for(let c=0;c<width;c++){
      const i=r*width+c,cell=btn('',()=>update(i,marking?'empty':'filled'),'pic-cell moon-cell');
      cell.oncontextmenu=event=>{event.preventDefault();update(i,'empty');};
      cells.push(cell);board.append(cell);
    }
  }
  paint();
  const actions=h('div','row');
  actions.append(mode,btn('Check picture',()=>{
    const guessed=state.map(value=>value==='filled'?'1':'0');
    const correct=guessed.join('')===d.grid.join('');
    if(correct||guessed.includes('1'))d.scoring?.attempt(!correct);
    if(correct)done();
    else message.textContent='Some fills are missing or misplaced. Check the row and column runs.';
  }));
  el.append(instructions('Numbers describe runs of filled squares. Leave a gap between runs. Use × to mark empty squares. Fully marked lines that match their clues are highlighted.'),board,actions,message);
}

function rebus(el,d,done){
  const chili=d.rebus==='chili';
  const twist=d.rebus==='twist';
  const curls=d.rebus==='curls';
  const move=d.rebus==='move';
  const visual=h('div',d.display?'rebus-visual':chili?'chili-rebus':twist?'twist-rebus':curls?'curl-rebus':move?'move-rebus':'star-rebus',d.display);
  visual.setAttribute('role','img');
  if(d.display){
    visual.setAttribute('aria-label',d.displayLabel||d.display);
  }else if(chili){
    visual.setAttribute('aria-label','A red chili gives off waves of heat. A hand reaches and quickly pulls away.');
    visual.append(h('span','rebus-chili'),h('span','rebus-heat'),h('span','rebus-hand'));
  }else if(twist){
    visual.setAttribute('aria-label','The letters P, L, O, T bend and rotate along a curling ribbon.');
    for(const letter of 'PLOT')visual.append(h('span',null,letter));
  }else if(curls){
    visual.setAttribute('aria-label','A forecast stamped BAD, four tangled letters H A I R, and a calendar tab marked DAY.');
    const hair=h('div','curl-rebus-hair');
    for(const letter of 'HAIR')hair.append(h('span',null,letter));
    visual.append(h('span','curl-rebus-stamp','BAD'),hair,h('span','curl-rebus-day','DAY'));
  }else if(move){
    visual.setAttribute('aria-label','A sign says ON THE above three frames. The word MOVE travels from left to right across the frames.');
    const frames=h('div','move-rebus-frames');
    for(let i=0;i<3;i++){
      const frame=h('div');
      frame.append(h('b',null,'MOVE'));
      frames.append(frame);
    }
    visual.append(h('span',null,'ON THE'),frames);
  }else{
    visual.setAttribute('aria-label','Two eyes. Each black pupil is replaced by a sparkling five-pointed star.');
    for(let i=0;i<2;i++){
      const eye=h('span','rebus-eye');
      eye.append(h('span','rebus-iris'),h('span','rebus-star','★'));visual.append(eye);
    }
  }
  const message=status();
  const {form}=field('Your answer',value=>{
    const guess=normal(value),correct=(d.answers||[d.answer]).some(answer=>normal(answer)===guess);
    if(guess)d.scoring?.attempt(!correct);
    if(correct)done({submittedAnswer:value.trim()});
    else message.textContent='Try a familiar phrase that describes what you see.';
  });
  el.append(instructions('Which familiar expression does this picture suggest?'),visual,form,message);
}

function wordladder(el,d,done){
  el.append(instructions('Change one letter at a time to turn '+d.start+' into '+d.end+'. Each step must be an English word. You have '+d.maxMoves+' moves.'));
  withAsset(el,dictionary,words=>{
    const chain=loadGame(d,[d.start]),list=h('ol','ladder-list'),message=status();
    function paint(){
      list.replaceChildren(...chain.map(word=>h('li','ladder-chip',word)));
      message.textContent=(d.maxMoves-chain.length+1)+' moves left.';
    }
    const {form,input}=field('Next four-letter word',(value,entry)=>{
      const guess=value.trim().toUpperCase();
      if(!words.has(guess)||guess.length!==4){message.textContent='Enter a four-letter English word.';return;}
      if([...guess].filter((letter,i)=>letter!==chain.at(-1)[i]).length!==1){
        message.textContent='Change exactly one letter from '+chain.at(-1)+'.';return;
      }
      if(chain.includes(guess)){message.textContent='That word is already in your ladder.';return;}
      if(chain.length>d.maxMoves){message.textContent='Undo a step to free a move.';return;}
      d.scoring?.attempt();
      chain.push(guess);entry.value='';paint();saveGame(d,chain);
      if(guess===d.end)done();
    },'Add word');
    input.maxLength=4;
    const undo=btn('Undo step',()=>{if(chain.length>1)chain.pop();paint();saveGame(d,chain);},'btn ghost');
    paint();el.append(list,form,undo,message);
  });
}

function svgNode(tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  return node;
}
function mapPath(rings, project){
  return rings.map(points=>points.map((pair,i)=>(i?'L':'M')+project(pair).map(n=>n.toFixed(2)).join(',')).join('')+'Z').join('');
}
function geography(el,d,done){
  const worldle=d.t==='worldle';
  if(d.illustration==='glacier-postcard'){
    const postcard=h('div','glacier-postcard');
    postcard.setAttribute('aria-hidden','true');
    postcard.append(h('span','glacier-boat'));
    el.append(postcard);
  }
  el.append(instructions(worldle
    ? 'Identify the country from its outline. Guesses show distance, direction, and approximate proximity between Natural Earth map reference points.'
    : 'Find the mystery country. Pick a place on the map or enter its name. Warmer guesses are closer, measured between Natural Earth map reference points.'));
  const loadCountries=async()=>{
    const parse=response=>response.json();
    const base=readAsset('countries.json',parse);
    if(!d.countryMapSupplement)return base;
    const [countries,supplement]=await Promise.all([base,readAsset(d.countryMapSupplement,parse)]);
    const entries=new Map(countries.map(row=>[row[0],row]));
    for(const row of supplement)entries.set(row[0],row);
    return [...entries.values()];
  };
  withAsset(el,loadCountries,data=>{
    const secret=data.find(row=>row[0]===d.country);
    const countries=new Map(data.map(row=>[normal(row[1]),row]));
    countries.set('REPUBLICOFKOREA',data.find(row=>row[0]==='KOR'));
    countries.set('ROK',countries.get('REPUBLICOFKOREA'));
    countries.set('UK',countries.get('UNITEDKINGDOM'));
    countries.set('USA',countries.get('UNITEDSTATES'));
    for(const alias of d.countryAliases||[])countries.set(normal(alias),secret);
    const history=h('ol','guess-history map-history'),message=status();
    const options=data.map(([,label])=>({label})).sort((a,b)=>a.label.localeCompare(b.label));
    const painted=new Map(),guessed=new Set();
    function paintGuess(guess){
      guessed.add(guess[0]);
      const {km,direction,proximity}=countryFeedback(guess,secret);
      const distance=new Intl.NumberFormat('en').format(km)+' km';
      const temperature=km<600?'Very hot':km<2000?'Hot':km<4500?'Warm':km<8000?'Cool':'Cold';
      const colors={'Very hot':'#bc4a49',Hot:'#d46f4f',Warm:'#e9a854',Cool:'#83a6c1',Cold:'#6563a1'};
      painted.get(guess[0])?.setAttribute('fill',colors[temperature]);
      history.prepend(h('li',null,guess[1]+' · '+(worldle?distance+' '+direction+' · '+proximity+'% proximity':temperature+' · '+distance)));
      message.textContent=worldle?'The direction points from your guess toward the answer.':temperature+'. Try another country.';
    }
    const {form,input}=field('Country name',(value,entry)=>{
      picker.close();
      const guess=countries.get(normal(value));
      if(!guess){message.textContent='Choose a country from the Natural Earth roster.';return;}
      if(guess===secret){d.scoring?.attempt();done();return;}
      if(guessed.has(guess[0])){message.textContent='You already guessed '+guess[1]+'.';return;}
      d.scoring?.attempt();
      paintGuess(guess);saveGame(d,[...guessed]);
      entry.select();
      picker.close();
    });
    const picker=puzzlePicker(input,{
      label:'Country suggestions',toggleLabel:'Show country suggestions',
      options:()=>{
        const query=normal(input.value),exact=countries.get(query);
        return options.filter(({label})=>label===exact?.[1]||normal(label).includes(query));
      },
      onPick:({label})=>{input.value=label;},
    });
    form.classList.add('puzzle-combobox-field');
    form.prepend(picker.root);
    if(worldle){
      const bounds=d.outlineBounds;
      const rings=bounds?secret[4].filter(ring=>ring.every(([x,y])=>x>=bounds[0]&&x<=bounds[2]&&y>=bounds[1]&&y<=bounds[3])):secret[4];
      const points=rings.flat();
      const meanLat=(Math.min(...points.map(([,y])=>y))+Math.max(...points.map(([,y])=>y)))/2;
      const aspect=Math.cos(meanLat*Math.PI/180);
      const projected=points.map(([x,y])=>[x*aspect,-y]);
      const minX=Math.min(...projected.map(([x])=>x)), maxX=Math.max(...projected.map(([x])=>x));
      const minY=Math.min(...projected.map(([,y])=>y)), maxY=Math.max(...projected.map(([,y])=>y));
      const svg=svgNode('svg',{viewBox:[minX-.3,minY-.3,maxX-minX+.6,maxY-minY+.6].join(' '),class:'country-outline',role:'img',
        'aria-label':d.outlineLabel||'An unlabeled east Asian peninsula with an offshore island south of the mainland'});
      svg.append(svgNode('path',{d:mapPath(rings,([x,y])=>[x*aspect,-y]),'fill-rule':'evenodd'}));el.append(svg);
    }else{
      const svg=svgNode('svg',{viewBox:'0 0 360 161',class:'geography-map',role:'img','aria-label':'World map. The labeled country entry provides a keyboard alternative to picking a region.'});
      svg.append(svgNode('rect',{width:360,height:161,fill:'#dbe8ec'}));
      for(const [code,name,,,rings] of data){
        const shape=svgNode('path',{d:mapPath(rings,([x,y])=>[x+180,82-y]),fill:'#9eae9b','fill-rule':'evenodd'});
        const title=svgNode('title',{});title.textContent=name;shape.append(title);
        shape.addEventListener('click',()=>{input.value=name;input.focus();picker.close();});
        painted.set(code,shape);svg.append(shape);
      }
      el.append(svg);
    }
    for(const code of loadGame(d,[])){
      const guess=data.find(row=>row[0]===code);
      if(guess)paintGuess(guess);
    }
    el.append(form,message,history);
  });
}

function mastermind(el,d,done){
  const pegs=h('div','frosting-pegs'),recap=h('section','master-recap'),history=h('ol','master-history'),message=status();
  const ingredients=Boolean(d.ingredientCode);
  const pegCode=d.paletteStyle==='pegs'||d.paletteStyle==='swatches';
  const item=ingredients?'ingredients':pegCode?'colors':'frosting colors';
  const legend=h('p','master-legend');
  legend.append(h('span','master-match exact'), ' Right slot ', h('span','master-match misplaced'), ' Elsewhere');
  legend.querySelectorAll('.master-match').forEach(peg=>peg.setAttribute('aria-hidden','true'));
  history.setAttribute('role','list');
  history.setAttribute('aria-label','Guess history');
  history.tabIndex=0;
  recap.hidden=true;
  recap.append(h('h2','master-history-title','Guess history'),legend,history);
  const guesses=loadGame(d,[]);

  function swatch(index){
    const ingredient=d.ingredientArt?.[index];
    const icon=h('span',ingredient?'recipe-ingredient recipe-'+ingredient:ingredients?'ingredient-glass':pegCode?'master-color-peg':'frosting-swatch');
    if(d.paletteStyle==='swatches')icon.classList.add('master-paint-swatch');
    icon.setAttribute('aria-hidden','true');
    if(d.colors[index])icon.style.setProperty('--frost',d.colors[index][1]);
    return icon;
  }

  const choices=d.colors.map(([label],index)=>({label,index,icon:()=>swatch(index)}));
  const slots=d.code.map((_,i)=>{
    const slot=h('div','frosting-slot'),label=(ingredients||pegCode?'Slot ':'Cupcake ')+(i+1);
    const control=h('button');
    control.type='button';
    let icon=swatch();
    function setChoice(index){
      control.value=index;
      control.textContent=d.colors[index]?.[0]??(ingredients?'Select ingredient':'Select color');
      control.setAttribute('aria-label',label+', '+control.textContent);
      const updated=swatch(index);
      icon.replaceWith(updated);
      icon=updated;
    }
    const picker=puzzlePicker(control,{label:label+' options',options:()=>choices,onPick:({index})=>setChoice(index)});
    slot.append(h('span',null,label),icon,picker.root);pegs.append(slot);
    setChoice(guesses.at(-1)?.[i]??'');
    return {control,reset:()=>setChoice('')};
  });
  function addGuess(guess,index){
    const {exact,misplaced}=mastermindScore(d.code,guess.map(Number));
    const tries=index+1;
    const row=h('li','master-history-row');
    const number=h('span','master-history-number',String(tries));
    number.setAttribute('aria-label','Guess '+tries);
    const tokens=h('div','master-attempt');
    tokens.style.setProperty('--slots',guess.length);
    for(const index of guess){
      const token=h('span','master-attempt-slot');
      token.append(swatch(index),h('span',null,d.colors[index][0]));
      tokens.append(token);
    }
    const score=exact+' in the right slot, '+misplaced+' in another slot';
    const feedback=h('div','master-feedback');
    feedback.setAttribute('role','img');
    feedback.setAttribute('aria-label',score);
    for(let i=0;i<guess.length;i++){
      feedback.append(h('span','master-match '+(i<exact?'exact':i<exact+misplaced?'misplaced':'unmatched')));
    }
    row.append(number,tokens,feedback);
    history.append(row);
    recap.hidden=false;
    history.scrollTop=history.scrollHeight;
    message.textContent=score+'. '+(d.maxGuesses-tries)+' guesses left.';
    if(tries===d.maxGuesses){check.disabled=true;message.textContent=score+'. Out of guesses. Start a fresh tray to try again.';}
    return exact;
  }
  const actions=h('div','row');
  const check=btn(d.checkLabel||(ingredients?'Check cocktail code':pegCode?'Check code':'Check frosting code'),()=>{
    const guess=slots.map(({control})=>control.value);
    if(guess.includes('')||new Set(guess).size!==guess.length){
      message.textContent='Choose '+d.code.length+' different '+item+'.';return;
    }
    d.scoring?.attempt();
    guesses.push(guess);saveGame(d,guesses);
    if(addGuess(guess,guesses.length-1)===d.code.length)done({result:recap});
  });
  actions.append(check,btn('Fresh tray',()=>{
    guesses.length=0;saveGame(d,guesses);history.replaceChildren();recap.hidden=true;
    slots.forEach(slot=>slot.reset());check.disabled=false;message.textContent='New tray ready.';
  },'btn ghost'));
  el.append(instructions('Find the order of '+d.code.length+' different '+item+' in '+d.maxGuesses+
    ' guesses. A filled peg marks an exact match. A ring marks a match in a different slot.'),recap,pegs,actions,message);
  guesses.forEach(addGuess);
}

const roomSymbols=['Lamp','Plant','Chair','Vase','Mirror','Cushion'];
function roomIcon(name){
  const art=h('span','room-icon room-'+name.toLowerCase().replaceAll(' ','-'));
  art.setAttribute('aria-hidden','true');
  return art;
}
function sudoku(el,d,done){
  const size=d.solution.length,board=chooseBox(size,'room-grid'),palette=h('div','room-palette'),message=status();
  const numbers=size===4&&!d.symbols;
  const symbols=d.symbols||(numbers?['1','2','3','4']:roomSymbols);
  const boxHeight=2,boxWidth=size/boxHeight;
  const givens=letters(d.givens),state=loadGame(d,[...givens]),cells=[];
  let selected=-1;
  function paint(){
    cells.forEach((cell,i)=>{
      const symbol=symbols[Number(state[i])-1];
      cell.replaceChildren(...(symbol?[numbers?symbol:roomIcon(symbol)]:[]));
      cell.setAttribute('aria-label',cellName(i,size)+': '+(symbol||'empty'));
      pressState(cell,i===selected);
    });
  }
  function place(value){
    if(selected<0){message.textContent='Select an empty or editable room square first.';return;}
    state[selected]=value;message.textContent='';paint();saveGame(d,state);
  }
  state.forEach((value,i)=>{
    const cell=btn('',()=>{selected=i;paint();},'room-cell');
    cell.disabled=givens[i]!=='.';
    const row=Math.floor(i/size),col=i%size;
    cell.classList.toggle('room-edge',(col+1)%boxWidth===0&&col<size-1);
    cell.classList.toggle('room-divider',(row+1)%boxHeight===0&&row<size-1);
    cell.onkeydown=event=>{
      const isDigit=/^[1-9]$/.test(event.key)&&Number(event.key)<=symbols.length;
      if(isDigit||['Backspace','Delete'].includes(event.key)){
        event.preventDefault();selected=i;place(isDigit?event.key:'.');
      }
    };
    cells.push(cell);board.append(cell);
  });
  symbols.forEach((name,i)=>{
    const choice=btn('',()=>place(String(i+1)),'btn ghost');
    if(!numbers)choice.append(roomIcon(name));
    choice.append(document.createTextNode(name));palette.append(choice);
  });
  palette.append(btn('Erase',()=>place('.'),'btn ghost'));
  paint();
  const howTo=numbers?'Place 1–4 once in each row, column, and 2 × 2 box.':'Use each object once in every row, column, and outlined 2 × 3 room.';
  el.append(instructions(howTo+' Select a square, then a '+(numbers?'number.':'symbol.')+' The keyboard accepts 1–'+size+' in palette order.'),board,palette,
    btn(numbers?'Check grid':'Check room',()=>{
      const correct=state.join('')===d.solution.join('');
      if(!state.includes('.'))d.scoring?.attempt(!correct);
      if(correct)done();
      else message.textContent=state.includes('.')?'Fill the remaining squares first.':'At least one square has the wrong entry.';
    }),message);
}

function cryptogram(el,d,done){
  if(d.illustration==='climbing-wall')el.append(puzzleVignette('climbing-wall',6));
  const shift=d.shift??7,key=d.key??alphabet.slice(shift)+alphabet.slice(0,shift);
  const cipher=encode(d.answer,key),panel=h('div','cipher-panel'),row=h('div','cipher-alphabet'),message=status();
  const assigned=new Map(loadGame(d,[])),letterCells=[];
  for(const cipherWord of cipher.split(' ')){
    const word=h('span','cipher-word');
    for(const cipherChar of cipherWord){
      const cell=h('span','cipher-letter'),plain=h('strong',null,/[A-Z]/.test(cipherChar)?'·':cipherChar);
      cell.append(h('small',null,cipherChar),plain);word.append(cell);
      if(/[A-Z]/.test(cipherChar))letterCells.push([cipherChar,plain]);
    }
    panel.append(word);
  }
  const update=()=>letterCells.forEach(([letter,display])=>display.textContent=assigned.get(letter)||'·');
  const boardLetters=[...new Set(cipher.match(/[A-Z]/g))].sort();
  for(const letter of boardLetters){
    const label=h('label','cipher-key',letter);
    const input=h('input');
    input.value=assigned.get(letter)||'';
    input.setAttribute('aria-label','Decode ciphertext letter '+letter);
    input.maxLength=1;input.autocomplete='off';input.autocapitalize='characters';
    input.onfocus=()=>input.select();
    input.oninput=()=>{
      const value=input.value.toUpperCase().replace(/[^A-Z]/g,'').slice(-1);
      if(value&&[...assigned].some(([key,other])=>key!==letter&&other===value)){
        input.value=assigned.get(letter)||'';
        message.textContent='That plaintext letter is already assigned.';
      }else{
        input.value=value;
        assigned.delete(letter);
        if(value)assigned.set(letter,value);
        message.textContent='';update();saveGame(d,[...assigned]);
      }
    };
    label.append(input);row.append(label);
  }
  const check=btn('Check substitution',()=>{
    if(assigned.size<boardLetters.length){message.textContent='Decode each distinct ciphertext letter first.';return;}
    const correct=cipher.replace(/[A-Z]/g,letter=>assigned.get(letter))===d.answer;
    d.scoring?.attempt(!correct);
    if(correct)done();
    else message.textContent='Some letters don’t fit the motto yet.';
  });
  update();
  el.append(instructions('Each coded letter stands for one letter in the motto. Assign letters below. Repeated letters update together, and no two codes can represent the same letter.'),panel,row,check,message);
}

function songGuess(el,d,done){
  const record=h('div','rainy-record'),clues=h('ol','case-file'),message=status();
  record.setAttribute('aria-hidden','true');
  for(let i=0;i<15;i++){
    const bar=h('i');
    bar.style.setProperty('--bar',String(18+(i*11)%35)+'px');
    record.append(bar);
  }
  const saved=loadGame(d,{count:1,misses:0});
  let count=0,misses=saved.misses;
  function reveal(){
    if(count<d.clues.length)clues.append(h('li',null,d.clues[count++]));
    next.disabled=count===d.clues.length;
    saveGame(d,{count,misses});
  }
  const next=btn('Reveal next clue',()=>{d.scoring?.hint();reveal();},'btn ghost');
  function lose(){
    message.textContent='Out of guesses. Try again when you’re ready.';
    form.hidden=true;
    el.append(btn('Try again',()=>{saveGame(d,{count:1,misses:0});el.replaceChildren();songGuess(el,d,done);},'btn ghost'));
  }
  const {form}=field('Song title',(value,input)=>{
    const guess=normal(value);
    if(!guess){message.textContent='Enter a song title first.';return;}
    d.scoring?.attempt();
    if([d.answer,...(d.alt||[])].some(answer=>guess===normal(answer))){done({submittedAnswer:value.trim()});return;}
    misses++;
    if(d.attempts&&misses===d.attempts){
      reveal();lose();
      return;
    }
    const hasMore=count<d.clues.length;
    reveal();input.select();
    message.textContent=(hasMore?'That’s not the song. A new clue is open.':'That’s not the song. Try again with all the clues.')+
      (d.attempts?' '+(d.attempts-misses)+' guesses left.':'');
  });
  while(count<saved.count)reveal();
  const intro=d.attempts?'Identify the song from the clue cards in '+d.attempts+' guesses.':'Identify the song from the clue cards.';
  el.append(instructions(intro+' Reveal another whenever you need one.'),record,clues,next,form,message);
  if(d.audio){const audio=h('audio');audio.controls=true;audio.src=d.audio;el.append(audio);}
  if(d.spotifyTrack)el.append(songPlayer(d.spotifyTrack,{testing:d.testing}));
  if(d.attempts&&misses===d.attempts)lose();
  else if(d.attempts&&misses)message.textContent=(d.attempts-misses)+' guesses left.';
}

function spellingBee(el,d,done){
  el.append(instructions('Find at least '+d.goal+' words to unlock the photo. Use '+d.center+
    ' in every word. Letters can repeat. Four-letter words earn 1 point, longer words earn 1 per letter, and using all seven adds 7 bonus points.'));
  function render(words){
    const found=new Set(),rack=h('div','bee-letters'),list=h('ul','bee-found'),message=status();
    const progress=h('p','puzzle-progress bee-score');
    list.setAttribute('aria-label','Found words');
    let score=0;
    function updateScore(){
      progress.textContent=found.size+(found.size===1?' word':' words')+' · '+score+(score===1?' point':' points');
    }
    const reveal=btn('Reveal photo',()=>done({message:'You found '+found.size+' words for '+score+' points.',result:list}));
    reveal.hidden=true;
    function addWord(word){
      found.add(word);
      const pangram=new Set(word).size===d.letters.length;
      const points=(word.length===4?1:word.length)+(pangram?7:0);
      score+=points;
      const chip=h('li',pangram?'bee-pangram':'');
      chip.append(h('span',null,word+(pangram?' · Pangram':'')),h('span','bee-word-points','+'+points));
      list.append(chip);
      updateScore();
      reveal.hidden=found.size<d.goal;
      return {pangram,points};
    }
    const {form,input}=field('Build a word',(value,entry)=>{
      const word=value.trim().toUpperCase();
      if(found.has(word)){message.textContent='You already found '+word+'.';return;}
      if(word.length<4||!word.includes(d.center)||[...word].some(letter=>!d.letters.includes(letter))){
        message.textContent='Use at least four of the available letters, including '+d.center+'.';return;
      }
      if(!words.has(word)){message.textContent='That word isn’t in this dictionary.';return;}
      d.scoring?.attempt();
      const {pangram,points}=addWord(word);
      entry.value='';saveGame(d,[...found]);
      message.textContent=(pangram?'Pangram! ':'')+word+' earned '+points+(points===1?' point.':' points.');
      if(found.size===d.goal)message.textContent+=' Keep playing or reveal your photo.';
    },'Submit word');
    form.classList.add('bee-form');
    input.autocapitalize='characters';
    function letterTile(letter,className){
      const tile=btn(letter,()=>{input.value+=tile.textContent;},className);
      return tile;
    }
    const center=letterTile(d.center,'bee-letter middle');
    center.setAttribute('aria-label',d.center+' (required letter)');
    const outer=[...d.letters].filter(letter=>letter!==d.center).map(letter=>letterTile(letter,'bee-letter'));
    rack.append(center,...outer);
    const controls=h('div','row bee-controls');
    controls.append(btn('Delete letter',()=>{input.value=input.value.slice(0,-1);},'btn ghost'),btn('Shuffle letters',()=>{
      const before=outer.map(tile=>tile.textContent);
      const after=shuffled(before);
      if(after.every((letter,i)=>letter===before[i]))after.push(after.shift());
      outer.forEach((tile,i)=>{tile.textContent=after[i];});
    },'btn ghost'));
    const prize=h('div','row');
    prize.append(reveal);
    form.insertBefore(rack,input.nextElementSibling);
    form.insertBefore(controls,rack.nextElementSibling);
    updateScore();
    loadGame(d,[]).forEach(addWord);
    el.append(progress,form,message,prize,list);
  }
  if(d.words)render(new Set(d.words.map(normal)));
  else withAsset(el,()=>dictionary(d.dictionary||'bee-words.txt'),render);
}

function waffle(el,d,done){
  const target=letters(d.grid),n=d.grid.length,board=chooseBox(n,'interior-waffle'),message=status();
  const lines=[];
  for(let i=0;i<n;i++){
    for(const line of [Array.from({length:n},(_,j)=>i*n+j),Array.from({length:n},(_,j)=>j*n+i)]){
      if(line.every(cell=>target[cell]!=='#'))lines.push(line);
    }
  }
  const startingTiles=()=>d.start?[...d.start]:waffleStart(d.grid,d.scramble);
  const saved=loadGame(d,{state:startingTiles(),moves:0});
  let {state,moves}=saved,selection=-1;
  const swapsLeft=()=>moves===d.maxSwaps?'Out of swaps. Reset the tiles to try again.':(d.maxSwaps-moves)+' swaps left.';
  const tiles=target.map((letter,i)=>letter==='#'?h('span','waffle-gap'):btn('',()=>{
    if(moves===d.maxSwaps)return;
    if(selection===i){selection=-1;paint();return;}
    if(selection<0){selection=i;paint();return;}
    [state[selection],state[i]]=[state[i],state[selection]];
    d.scoring?.attempt();
    selection=-1;moves++;paint();saveGame(d,{state,moves});
    if(state.every((letter,j)=>letter===target[j]))done();
    else message.textContent=swapsLeft();
  },'waffle-cell'));
  function paint(){
    const elsewhere=new Set();
    for(const line of lines){
      const unmatched=line.filter(i=>state[i]!==target[i]);
      const extras=unmatched.map(i=>target[i]);
      for(const i of unmatched){
        const available=extras.indexOf(state[i]);
        if(available!==-1){elsewhere.add(i);extras.splice(available,1);}
      }
    }
    tiles.forEach((tile,i)=>{
      if(target[i]==='#')return;
      const color=state[i]===target[i]?'correct':elsewhere.has(i)?'present':'absent';
      const description={correct:'in place',present:'elsewhere in an intersecting word',absent:'not needed in this row or column'};
      tile.textContent=state[i];tile.dataset.score=color;
      tile.classList.toggle('selected',selection===i);
      tile.setAttribute('aria-label',cellName(i,n)+': '+state[i]+', '+description[color]);
      pressState(tile,selection===i);
    });
  }
  board.append(...tiles);message.textContent=swapsLeft();paint();
  const instructionsText='Swap two letter tiles at a time to form six interlocking words. Green is in place. Gold belongs elsewhere in its row or column.';
  el.append(instructions(instructionsText+(target.includes('#')?' The gaps stay put.':'')),board,message,
    btn('Reset tiles',()=>{state=startingTiles();selection=-1;moves=0;paint();saveGame(d,{state,moves});message.textContent=swapsLeft();},'btn ghost'));
}

function pinpoint(el,d,done){
  const list=h('ol','case-file'),message=status();
  const skyline=d.illustration==='atlanta-skyline'?puzzleVignette('atlanta-skyline',5):null;
  let count=0;
  function reveal(){
    list.append(h('li',null,d.clues[count++]));
    skyline?.style.setProperty('--visible-buildings',count);
    next.disabled=count===d.clues.length;
    saveGame(d,count);
  }
  const next=btn('Reveal next clue',()=>{d.scoring?.hint();reveal();},'btn ghost');
  const previouslyRevealed=loadGame(d,1);
  while(count<previouslyRevealed)reveal();
  const {form}=field(d.guessLabel||'Name the place',value=>{
    const guess=normal(value),correct=d.answers.some(answer=>normal(answer)===guess);
    if(guess)d.scoring?.attempt(!correct);
    if(correct){
      const early=count<=2?'Found it with only '+count+' '+(count===1?'clue!':'clues!'):'';
      done({submittedAnswer:value.trim(),message:[early,d.success].filter(Boolean).join(' ')});
    }else message.textContent='That guess doesn’t fit the clues yet.';
  });
  el.append(instructions('Use the clues to find their connection. Guess whenever you’re ready.'));
  if(skyline)el.append(skyline);
  el.append(list,next,form,message);
}

function riddle(el,d,done){
  const message=status();
  const {form}=field('Your answer',value=>{
    if(d.a.some(answer=>normal(answer)===normal(value)))done({submittedAnswer:value.trim()});
    else message.textContent=d.tryAgain||'Try another answer that fits every line.';
  });
  if(d.invitation)el.append(h('p','quest-invitation',d.invitation));
  el.append(instructions('Read the riddle and enter your answer.'),h('blockquote','final-riddle',d.q),form,message);
}

export const personalGames = {wordle,connections,crossword,semantle,scramble,hints:whoAmI,spotle,cryptic:crossword,
  airdraw:(el, d, done)=>mountAirDraw(el,done,()=>d.scoring?.begin()),
  strands:wordPaths,queens,nonogram,rebus,wordladder,worldle:geography,mastermind,sudoku,cryptogram,
  globle:geography,songguess:songGuess,spellingbee:spellingBee,waffle,pinpoint,mysterysearch:wordPaths,riddle};

export function pintMeter(pints,style){
  const meter=h('div','pint-meter');
  if(style)meter.dataset.pintStyle=style;
  meter.setAttribute('role','img');
  meter.setAttribute('aria-label','Difficulty: '+pints+' out of five pints.');
  const glasses=h('span','pint-glasses');
  glasses.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++){
    const glass=h('span','pint-glass');
    if(i<pints){
      const liquid=h('span','pint-liquid');
      liquid.style.setProperty('--delay',i*65+'ms');
      glass.append(liquid);
    }
    glasses.append(glass);
  }
  const label=h('span',null,pints+' / 5 pints');
  label.setAttribute('aria-hidden','true');
  meter.append(glasses,label);
  return meter;
}

export function personalAnswer(d){
  if(d.t==='airdraw')return '';
  const solvedGrid=d.solution||d.grid;
  if(solvedGrid&&['crossword','cryptic','nonogram','sudoku','waffle'].includes(d.t))return solvedGrid.join(' / ');
  if(d.regions){
    const n=d.regions.length;
    function find(columns){
      if(columns.length===n){
        return snakesValid(columns.map((c,r)=>r*n+c),d.regions)?columns:null;
      }
      for(let c=0;c<n;c++){
        if(columns.includes(c)||Math.abs(c-columns.at(-1))<=1||columns.some((v,r)=>d.regions[r][v]===d.regions[columns.length][c]))continue;
        const result=find([...columns,c]);if(result)return result;
      }
      return null;
    }
    return find([])?.map((column,row)=>'R'+(row+1)+'C'+(column+1)).join(', ');
  }
  if(d.paths)return Object.keys(d.paths).map(word=>d.displayWords?.[word]||word).join(', ')+(d.answer?' · '+d.answer:'');
  if(d.groups)return d.groups.map(group=>group.name+' ('+group.words.join(', ')+')').join(' · ');
  if(d.code)return d.code.map(slot=>d.colors[slot][0]).join(' → ');
  if(d.t==='spellingbee'){
    const examples=d.exampleWords||d.words?.slice(0,d.goal)||['ACRE','AREA','CAME','CARE','CREAM','LACE','RACE','SEAL','CARAMELS (pangram)'];
    return 'Example words: '+examples.join(', ');
  }
  if(d.t==='wordladder')return 'One solution: '+(d.referencePath||['COLD','CORD','CARD','WARD','WARM']).join(' → ')+'.';
  return d.answerLabel||d.answer||d.word||d.ranked?.[0]||d.a?.[0]||'';
}
