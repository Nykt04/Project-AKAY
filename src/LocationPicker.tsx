import { useEffect, useId, useRef, useState } from 'react';
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { FacilityIcon } from './FacilityIcon';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { NavigationArrow } from '@phosphor-icons/react/dist/csr/NavigationArrow';
import { useBuilding } from './buildings';

export function normalizeWheelDelta(deltaY: number, deltaMode: number, pageHeight: number): number {
  if (deltaMode === 1) return deltaY * 16;
  if (deltaMode === 2) return deltaY * pageHeight;
  return deltaY;
}

export function nextListScrollTop(currentScrollTop: number, listHeight: number, itemTop: number, itemHeight: number): number {
  if (itemTop < currentScrollTop) return itemTop;
  if (itemTop + itemHeight > currentScrollTop + listHeight) return itemTop + itemHeight - listHeight;
  return currentScrollTop;
}

export function LocationPicker({label,value,onChange,invalid=false}:{label:string;value:string;onChange:(id:string)=>void;invalid?:boolean}) {
  const { facilities, floorName, nodeById } = useBuilding();
  const [open,setOpen]=useState(false), [query,setQuery]=useState(''), [active,setActive]=useState(0);
  const root=useRef<HTMLDivElement>(null), popover=useRef<HTMLDivElement>(null), list=useRef<HTMLUListElement>(null), input=useRef<HTMLInputElement>(null), trigger=useRef<HTMLButtonElement>(null), id=useId();
  const suppressBlur=useRef(false), blurTimer=useRef<number|undefined>(undefined), enterDown=useRef(false), suppressTriggerEnter=useRef(false), scrollSource=useRef<'keyboard'|null>(null);
  const selected=nodeById[value];
  const isStart = label.toLowerCase().includes('start');
  const matches=facilities.filter(n=>`${n.name} ${floorName(n.floor)}`.toLowerCase().includes(query.trim().toLowerCase()));
  const activeId=matches[active]?`${id}-${matches[active].id}`:undefined;

  const keepOpenDuringPointer=()=>{
    suppressBlur.current=true;
    window.clearTimeout(blurTimer.current);
    blurTimer.current=window.setTimeout(()=>{suppressBlur.current=false;},0);
  };

  useEffect(()=>()=>window.clearTimeout(blurTimer.current),[]);
  useEffect(()=>{
    const onKeyDown=(e:KeyboardEvent)=>{
      if(e.key==='Enter')enterDown.current=true;
    };
    const onKeyPress=(e:KeyboardEvent)=>{
      if(e.key==='Enter'&&(e.target===input.current||(suppressTriggerEnter.current&&e.target===trigger.current))){
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const resetEnter=(e?:Event)=>{
      if(e&&e.type==='keyup'&&(e as KeyboardEvent).key!=='Enter')return;
      enterDown.current=false;
      suppressTriggerEnter.current=false;
    };
    document.addEventListener('keydown',onKeyDown,true);
    document.addEventListener('keypress',onKeyPress,true);
    document.addEventListener('keyup',resetEnter,true);
    window.addEventListener('blur',resetEnter);
    return()=>{
      document.removeEventListener('keydown',onKeyDown,true);
      document.removeEventListener('keypress',onKeyPress,true);
      document.removeEventListener('keyup',resetEnter,true);
      window.removeEventListener('blur',resetEnter);
    };
  },[]);
  useEffect(()=>{if(open){setQuery('');setActive(0);scrollSource.current=null;input.current?.focus();}},[open]);
  useEffect(()=>{
    if(!open||!activeId||scrollSource.current!=='keyboard')return;
    scrollSource.current=null;
    const ul=list.current, item=document.getElementById(activeId);
    if(!ul||!item)return;
    const listRect=ul.getBoundingClientRect(), itemRect=item.getBoundingClientRect();
    const itemTop=itemRect.top-(listRect.top+ul.clientTop)+ul.scrollTop;
    ul.scrollTop=nextListScrollTop(ul.scrollTop,ul.clientHeight,itemTop,itemRect.height);
  },[open,activeId]);
  useEffect(()=>{
    if(!open)return;
    const closeOutside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
    const closeEscape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);trigger.current?.focus();}};
    document.addEventListener('pointerdown',closeOutside);
    document.addEventListener('keydown',closeEscape);
    return()=>{
      document.removeEventListener('pointerdown',closeOutside);
      document.removeEventListener('keydown',closeEscape);
    };
  },[open]);
  useEffect(()=>{
    if(!open)return;
    const el=popover.current;
    if(!el)return;
    const onWheel=(event:WheelEvent)=>{
      const ul=list.current;
      if(!ul||ul.contains(event.target as Node))return;
      if(ul.scrollHeight<=ul.clientHeight)return;
      const delta=normalizeWheelDelta(event.deltaY,event.deltaMode,ul.clientHeight);
      if(delta===0)return;
      event.preventDefault();
      ul.scrollTop+=delta;
    };
    el.addEventListener('wheel',onWheel,{passive:false});
    return()=>el.removeEventListener('wheel',onWheel);
  },[open]);

  const choose=(next:string)=>{
    if(enterDown.current)suppressTriggerEnter.current=true;
    onChange(next);
    setOpen(false);
    trigger.current?.focus();
  };

  return <div className={`location-picker ${isStart ? 'picker-start' : 'picker-dest'}`} ref={root} onBlur={event=>{
    if(suppressBlur.current)return;
    if(!event.currentTarget.contains(event.relatedTarget as Node|null))setOpen(false);
  }}>
    <div className="picker-label-row">
      <label id={`${id}-label`}>
        <span className={`picker-node-indicator ${isStart ? 'is-start' : 'is-dest'}`} aria-hidden="true">
          {isStart ? <NavigationArrow size={12} weight="bold" /> : <MapPin size={12} weight="bold" />}
        </span>
        {label}
      </label>
    </div>
    <div className="location-trigger-wrapper">
      <button ref={trigger} type="button" className={`location-trigger ${selected ? 'has-selection' : ''}`} aria-haspopup="listbox" aria-expanded={open}
        aria-controls={open?`${id}-list`:undefined} aria-invalid={invalid||undefined} aria-labelledby={`${id}-label ${id}-value`}
        onClick={()=>setOpen(!open)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);}}}>
        <span className="picker-facility-icon">
          <FacilityIcon category={selected?.category} size={18} />
        </span>
        <span id={`${id}-value`} className={!selected?'placeholder':''}>
          {selected ? (
            <>
              <span className="picker-location-name">{selected.name}</span>
              <span className="picker-location-floor">{floorName(selected.floor)}</span>
            </>
          ) : 'Choose a location'}
        </span>
        <CaretDown size={16} className={`picker-caret ${open ? 'is-open' : ''}`} aria-hidden="true"/>
      </button>
      {selected && (
        <button type="button" className="picker-clear-btn" aria-label={`Clear ${label.toLowerCase()}`} onClick={(e) => { e.stopPropagation(); onChange(''); }}>
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
    {open&&<div ref={popover} tabIndex={-1} className="location-popover" onPointerDownCapture={keepOpenDuringPointer} onMouseDownCapture={keepOpenDuringPointer}
      onKeyDown={event=>{
        if(event.key==='ArrowDown'){scrollSource.current='keyboard';event.preventDefault();setActive(i=>Math.max(0,Math.min(i+1,matches.length-1)));}
        if(event.key==='ArrowUp'){scrollSource.current='keyboard';event.preventDefault();setActive(i=>Math.max(i-1,0));}
        if(event.key==='PageDown'){scrollSource.current='keyboard';event.preventDefault();setActive(i=>Math.max(0,Math.min(i+5,matches.length-1)));}
        if(event.key==='PageUp'){scrollSource.current='keyboard';event.preventDefault();setActive(i=>Math.max(i-5,0));}
        if(event.key==='Enter'&&!(event.target instanceof HTMLButtonElement)){event.preventDefault();event.stopPropagation();if(matches[active])choose(matches[active].id);}
      }}>
      <div className="search-row" onClick={event=>{if(!(event.target instanceof HTMLButtonElement))input.current?.focus();}}><MagnifyingGlass size={16} aria-hidden="true"/>
        <input ref={input} role="combobox" aria-label={`Search ${label.toLowerCase()}`} aria-autocomplete="list" aria-expanded="true"
          aria-controls={`${id}-list`} aria-activedescendant={activeId} value={query} placeholder="Search facility or floor…"
          onChange={event=>{setQuery(event.target.value);setActive(0);if(list.current)list.current.scrollTop=0;}}/>
        {query&&<button type="button" className="icon-button" aria-label="Clear search" onClick={()=>{setQuery('');setActive(0);if(list.current)list.current.scrollTop=0;input.current?.focus();}}><X size={16} aria-hidden="true"/></button>}
      </div>
      <p className="picker-result-count" role="status">{matches.length} {matches.length===1?'location':'locations'}{query?' found':' available'}</p>
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="location-list">
        {matches.map((node,index)=><li role="option" aria-selected={value===node.id} id={`${id}-${node.id}`} key={node.id} className={active===index?'is-active':''}>
          <button type="button" tabIndex={-1} onClick={()=>choose(node.id)} onPointerMove={()=>{scrollSource.current=null;setActive(index);}}>
            <FacilityIcon category={node.category} size={18}/><span>{node.name}<small>{floorName(node.floor)}</small></span>{value===node.id&&<Check size={16} aria-hidden="true"/>}
          </button>
        </li>)}
        {!matches.length&&<li className="search-empty" role="presentation">No matching locations. Try a facility name or a floor.</li>}
      </ul>
      <div className="picker-footer"><span>Arrow keys to browse · Enter to select</span>{selected&&<button type="button" className="text-button" onClick={()=>choose('')}>Clear {label.toLowerCase()}</button>}</div>
    </div>}
  </div>;
}
