import { test } from "node:test";
import assert from "node:assert/strict";
import { BREAKPOINTS, TYPOGRAPHY } from "./foundation.ts";
import { BADGE_VARIANTS, BADGE_CLASS, LABEL_CLASS, SEPARATOR_CLASS, SEPARATOR_ORIENTATION } from "./primitives.ts";
import { centeredDialogMotion, nativeDialogMotion, motionDuration, DURATION, EASE_REVEAL } from "./motion.ts";
import { containDialogTab, focusDialog } from "./dialog-focus.ts";

test("semantic foundation keeps the existing Tailwind breakpoints and named typography",()=>{
  assert.deepEqual(BREAKPOINTS,{sm:"640px",md:"768px",lg:"1024px",xl:"1280px","2xl":"1536px"});
  assert.equal(TYPOGRAPHY["riva-ui"][0],"var(--type-size-ui)");
  assert.equal(TYPOGRAPHY["riva-figure"][1].letterSpacing,"var(--type-tracking-figures)");
});
test("the shared primitive appearance contracts preserve their public variants",()=>{
  assert.deepEqual(Object.keys(BADGE_VARIANTS),["default","secondary","destructive","outline","ghost","success","warning","neutral"]);
  assert.equal(BADGE_VARIANTS.success,"bg-moss-100 text-moss-700");
  assert.match(BADGE_CLASS,/inline-flex h-5/);
  assert.match(LABEL_CLASS,/text-\[13px\] font-medium/);
  assert.equal(SEPARATOR_CLASS,"shrink-0 bg-line");
  assert.deepEqual(SEPARATOR_ORIENTATION,{horizontal:"h-px w-full",vertical:"w-px h-full"});
});
test("desktop and native dialog recipes retain distinct motion and reduce it to zero",()=>{
  assert.deepEqual(centeredDialogMotion(false).initial,{opacity:0,scale:0.97,y:8});
  assert.deepEqual(nativeDialogMotion(false).initial,{opacity:0,y:8});
  assert.equal(centeredDialogMotion(false).transition.duration,DURATION.slow);
  assert.equal(nativeDialogMotion(false).transition.duration,DURATION.base);
  assert.deepEqual(centeredDialogMotion(false).transition.ease,EASE_REVEAL);
  for(const motion of [centeredDialogMotion(true),nativeDialogMotion(true)]){assert.equal(motion.initial,false);assert.equal(motion.transition.duration,0);}
  assert.equal(centeredDialogMotion(true).exit.transition.duration,0);
  assert.equal(motionDuration(DURATION.fast,null),DURATION.fast);
});
// A small deterministic DOM-contract fake exercises keyboard wrapping and
// initial focus logic without claiming browser-level focus restoration or accessibility certification.
test("custom dialog contains Tab and Shift+Tab and handles an empty dialog",()=>{
  const prevDocument=globalThis.document,prevComputed=globalThis.getComputedStyle;
  try {
    const doc={activeElement:null};globalThis.document=doc;globalThis.getComputedStyle=()=>({visibility:"visible"});
    const node=()=>({tabIndex:0,closest:()=>null,getAttribute:()=>null,matches:()=>false,getClientRects:()=>[{}],focus(){doc.activeElement=this;}});
    const first=node(),last=node(),outside=node();
    let children=[first,last];const dialog={...node(),querySelectorAll:()=>children,contains:value=>value===dialog||children.includes(value)};
    doc.activeElement=outside;focusDialog(dialog);assert.equal(doc.activeElement,dialog);
    function tab(shiftKey=false){let prevented=false;containDialogTab({key:"Tab",shiftKey,preventDefault(){prevented=true;}},dialog);return prevented;}
    assert.equal(tab(),true);assert.equal(doc.activeElement,first);
    assert.equal(tab(true),true);assert.equal(doc.activeElement,last);
    assert.equal(tab(),true);assert.equal(doc.activeElement,first);
    children=[];assert.equal(tab(),true);assert.equal(doc.activeElement,dialog);
  }finally{if(prevDocument===undefined)delete globalThis.document;else globalThis.document=prevDocument;if(prevComputed===undefined)delete globalThis.getComputedStyle;else globalThis.getComputedStyle=prevComputed;}
});
