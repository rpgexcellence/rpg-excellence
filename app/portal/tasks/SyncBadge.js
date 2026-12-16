'use client';
import {useEffect} from 'react';
export default function SyncBadge({count}){
 useEffect(()=>{window.dispatchEvent(new Event('rpg-alert-change'))},[count]);
 return null;
}