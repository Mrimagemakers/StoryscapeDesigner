import React, { useState, useEffect, useRef, useCallback } from 'react';

// ─── DATA ────────────────────────────────────────────────────────────────────
const MOVIES = [
  {id:'21X5lGlDOfg', title:'ISS Spacewalk 360°',          cat:'Space',     src:'NASA',       desc:'Float outside the International Space Station in a real NASA astronaut spacewalk — 360° immersive.'},
  {id:'cTiLa4EI8yI', title:'Deep Space Journey',           cat:'Space',     src:'ESA / NASA', desc:'Travel through nebulae, black holes and distant galaxies in this breathtaking cosmic VR film.'},
  {id:'SmsFg5rmVRM', title:'VR Roller Coaster',            cat:'Thrills',   src:'YouTube VR', desc:'Strap in for the most intense virtual roller coaster — every drop, twist and loop in full 360°.'},
  {id:'0PEMFuqUPv0', title:'Antarctica VR Experience',     cat:'Nature',    src:'BBC',        desc:'Explore the world\'s most remote wilderness — penguin colonies, glaciers, and endless polar ice.'},
  {id:'bsAGYHbhS6k', title:'Great Barrier Reef 360°',      cat:'Ocean',     src:'BBC Earth',  desc:'Dive beneath the waves into the living ocean paradise of Australia\'s Great Barrier Reef.'},
  {id:'uVEkSF_JYCQ', title:'Amazon Rainforest VR',         cat:'Nature',    src:'Nat Geo',    desc:'Immerse yourself in the staggering biodiversity of the Amazon in breathtaking 360° footage.'},
  {id:'RDuNj7HygSQ', title:'Jurassic World VR Expedition', cat:'Adventure', src:'Universal',  desc:'Walk alongside life-sized dinosaurs in Universal\'s official Jurassic World VR experience.'},
  {id:'A18GS-aXiS4', title:'Everest Summit VR',            cat:'Adventure', src:'Discovery',  desc:'Stand at 29,032 ft — the top of the world — in this breathtaking Everest summit VR film.'},
  {id:'OwLAj-hFp2o', title:'Great White Shark Encounter',  cat:'Ocean',     src:'Discovery',  desc:'Come face to face with the ocean\'s apex predator in crystal-clear 360° underwater footage.'},
  {id:'SzHlJaWQ1WA', title:'Yellowstone Geysers 360°',     cat:'Nature',    src:'Nat Geo',    desc:'Explore the geothermal wonders — erupting geysers, hot springs, and wildlife of Yellowstone.'},
  {id:'DXG2lLaQZfI', title:'Machu Picchu VR',              cat:'History',   src:'Google',     desc:'Wander the ancient Inca citadel in the clouds — 500 years of history alive in virtual reality.'},
  {id:'H4eYpd4qTik', title:'Tour de France VR',            cat:'Sports',    src:'YouTube',    desc:'Race through the French Alps and the Champs-Élysées in this immersive 360° cycling film.'},
  {id:'P2IfOLzqV0U', title:'Cirque du Soleil VR',          cat:'Arts',      src:'Cirque',     desc:'Experience the gravity-defying acrobatics and artistry of Cirque du Soleil in 360° VR.'},
  {id:'z1LBqRFkGBo', title:'Blue Angels Cockpit VR',       cat:'Thrills',   src:'US Navy',    desc:'Sit inside the cockpit of a Blue Angels F/A-18 Super Hornet during a full airshow performance.'},
];

const GAMES = [
  {title:'A-Frame Showcase',        ico:'🔺', cat:'WebXR',      plat:'Browser', url:'https://aframe.io/examples/showcase/',                desc:'Dozens of beautiful hand-crafted WebXR scenes — explore art, space, games and interactive demos.'},
  {title:'Mozilla Hubs',            ico:'🌍', cat:'Social VR',  plat:'Browser', url:'https://hubs.mozilla.com',                           desc:'Free social VR rooms in your browser. Meet people, explore custom worlds, host events — no download.'},
  {title:'Three.js WebXR Demos',    ico:'⬡',  cat:'WebXR',      plat:'Browser', url:'https://threejs.org/examples/?q=webxr',              desc:'Official Three.js WebXR demos — VR rooms, controllers, physics, and more. All open-source.'},
  {title:'Sketchfab VR',            ico:'🗿', cat:'3D/VR',      plat:'Browser', url:'https://sketchfab.com/vr',                           desc:'Explore millions of free 3D models in full VR — art, science, archaeology, architecture and more.'},
  {title:'Rec Room (Free)',         ico:'🎯', cat:'Multiplayer', plat:'PC/Web', url:'https://rec.net',                                    desc:'Free multiplayer VR — paintball, laser tag, co-op quests and sports. Cross-platform, always free.'},
  {title:'VRChat (Free)',           ico:'🎭', cat:'Social VR',  plat:'PC/Web',  url:'https://hello.vrchat.com',                           desc:'The world\'s biggest social VR platform. Infinite user-created worlds, avatars, and live events.'},
  {title:'Google Arts & Culture',   ico:'🎨', cat:'Education',  plat:'Browser', url:'https://artsandculture.google.com/project/vr',       desc:'Tour the world\'s greatest museums, UNESCO sites and natural wonders in immersive 360° VR.'},
  {title:'BabylonJS Playground',    ico:'⚡', cat:'WebXR',      plat:'Browser', url:'https://playground.babylonjs.com/',                  desc:'Live-edit and run real WebXR scenes in your browser. The best playground for learning XR.'},
  {title:'WebXR Samples',           ico:'📡', cat:'WebXR',      plat:'Browser', url:'https://immersive-web.github.io/webxr-samples/',     desc:'Official reference implementations of every WebXR feature — from the W3C Immersive Web group.'},
  {title:'CoSpaces Edu',            ico:'🏫', cat:'Education',  plat:'Browser', url:'https://cospaces.io/edu/',                           desc:'Create, explore and code VR/AR experiences collaboratively. Free educational tier available.'},
  {title:'NASA Eyes on Solar System',ico:'🪐',cat:'Education',  plat:'Web/PC',  url:'https://eyes.nasa.gov/apps/solar-system/',           desc:'Free NASA app — explore the solar system, spacecraft missions, and celestial bodies in 3D.'},
  {title:'Glitch WebXR Template',   ico:'🎪', cat:'WebXR',      plat:'Browser', url:'https://glitch.com/~aframe',                         desc:'Instant editable A-Frame VR template on Glitch — fork and build your own scene in minutes.'},
];

const TOOLS = [
  {name:'A-Frame',             ico:'🔺', cat:'Framework',   url:'https://aframe.io',                                  desc:'Premier HTML-based WebXR framework. Build VR scenes with custom components. MIT, no server needed.'},
  {name:'Babylon.js',          ico:'⚡', cat:'Engine',      url:'https://babylonjs.com',                              desc:'Powerful open-source WebXR engine. Used in enterprise, education, and consumer VR worldwide.'},
  {name:'Three.js',            ico:'⬡',  cat:'Library',     url:'https://threejs.org',                                desc:'The most widely used 3D web library. Full WebXR Device API support. MIT license.'},
  {name:'Unity (Free Tier)',   ico:'🎮', cat:'Engine',      url:'https://unity.com/download',                         desc:'Industry-standard game engine with full OpenXR/AR Foundation. Free personal & student license.'},
  {name:'Godot 4 Engine',      ico:'🤖', cat:'Engine',      url:'https://godotengine.org',                            desc:'Fully free, open-source game engine with OpenXR plugin. Lightweight and incredibly capable.'},
  {name:'Blender (Free)',      ico:'🧊', cat:'3D Creation', url:'https://blender.org',                                desc:'Free professional 3D modeling, rigging, animation, sculpting, and rendering for VR asset pipelines.'},
  {name:'Mozilla Spoke',       ico:'✏️', cat:'Scene Editor',url:'https://hubs.mozilla.com/spoke',                    desc:'Web-based drag-and-drop 3D scene editor for Mozilla Hubs. Build VR environments without any code.'},
  {name:'WebXR Emulator',      ico:'🖥️', cat:'Dev Tool',   url:'https://github.com/MozillaReality/WebXR-emulator-extension', desc:'Chrome/Firefox extension to emulate VR/AR headsets and controllers during browser development.'},
  {name:'PlayCanvas (Free)',   ico:'▶',  cat:'Engine',      url:'https://playcanvas.com',                             desc:'Cloud-hosted WebGL game engine with WebXR. Open-source, collaborative, free personal projects.'},
  {name:'Google Cardboard SDK',ico:'📦', cat:'Mobile SDK',  url:'https://developers.google.com/cardboard',            desc:'Official free SDK for building Cardboard-compatible Android and iOS VR apps. Apache 2.0 license.'},
  {name:'8th Wall (Free Tier)',ico:'📱', cat:'AR/VR',       url:'https://www.8thwall.com',                            desc:'Web-based AR/VR platform with free tier. Build browser-native spatial experiences without an app.'},
  {name:'Poly Pizza',          ico:'🍕', cat:'Free Assets', url:'https://poly.pizza',                                 desc:'Thousands of free CC0 low-poly 3D models perfect for WebXR and VR game development.'},
  {name:'OpenXR Standard',     ico:'🌐', cat:'Standard',    url:'https://www.khronos.org/openxr/',                    desc:'Royalty-free Khronos standard for XR hardware abstraction. The future of cross-platform VR/AR.'},
  {name:'Needle Engine',       ico:'🪡', cat:'Engine',      url:'https://needle.tools',                               desc:'WebXR-first engine that exports from Unity to web. Extremely fast load times. Free tier available.'},
];

const RESOURCES = [
  {name:'WebXR Device API — MDN',        ico:'📄', cat:'Docs',     url:'https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API', desc:'The definitive reference for the WebXR Device API from Mozilla Developer Network.'},
  {name:'A-Frame Documentation',          ico:'📘', cat:'Docs',     url:'https://aframe.io/docs/',                                           desc:'Complete A-Frame docs with entity-component system, primitives, animations, physics and AR.'},
  {name:'Immersive Web W3C',              ico:'🌐', cat:'Standard', url:'https://immersive-web.github.io',                                   desc:'Official W3C working group defining WebXR. Access specs, samples, latest drafts and meeting notes.'},
  {name:'Three.js VR Guide',              ico:'📗', cat:'Docs',     url:'https://threejs.org/docs/#manual/en/introduction/How-to-create-VR-content', desc:'Official Three.js guide for creating WebXR VR content with renderer setup and device orientation.'},
  {name:'Babylon.js Learn Hub',           ico:'🎓', cat:'Tutorial', url:'https://doc.babylonjs.com/journey',                                 desc:'Free interactive courses, sandbox demos, and reference docs for BabylonJS VR development.'},
  {name:'Mozilla Mixed Reality Blog',     ico:'🦊', cat:'Blog',     url:'https://blog.mozvr.com',                                            desc:'Insights, tutorials, WebXR experiments, and news directly from Mozilla\'s mixed reality team.'},
  {name:'Google Cardboard Developer Guide',ico:'📱',cat:'Docs',     url:'https://developers.google.com/cardboard/develop',                   desc:'Official developer documentation for Android and iOS Cardboard VR app development.'},
  {name:'Khronos glTF 2.0 Spec',         ico:'📐', cat:'Standard', url:'https://www.khronos.org/gltf/',                                     desc:'Universal 3D transmission format for VR/AR. Free spec, tutorials, validators and test models.'},
  {name:'WebXR Official Samples',         ico:'🧪', cat:'Samples',  url:'https://immersive-web.github.io/webxr-samples/',                    desc:'Reference implementations of every WebXR feature directly from the W3C working group.'},
  {name:'Sketchfab Free 3D Assets',       ico:'🗿', cat:'Assets',   url:'https://sketchfab.com/3d-models?features=downloadable&sort_by=-likeCount', desc:'Millions of free downloadable 3D models. Filter by license type for commercial-safe assets.'},
  {name:'OpenGameArt (VR Assets)',        ico:'🎨', cat:'Assets',   url:'https://opengameart.org',                                           desc:'Free open-license 2D/3D art, sounds, and music for VR/AR game projects.'},
  {name:'Reddit r/WebXR',                 ico:'👾', cat:'Community',url:'https://www.reddit.com/r/webxr/',                                   desc:'Active community for web-based VR/AR developers. Help, showcases, and announcements.'},
  {name:'Immersive Web Community Group',  ico:'💬', cat:'Community',url:'https://www.w3.org/community/immersive-web/',                       desc:'W3C community group for WebXR developers — discussions, proposals, and open calls.'},
];

const QUICKLINKS = [
  {t:'A-Frame Demos', u:'https://aframe.io/examples/showcase/'},
  {t:'Mozilla Hubs',  u:'https://hubs.mozilla.com'},
  {t:'WebXR Samples', u:'https://immersive-web.github.io/webxr-samples/'},
  {t:'Sketchfab VR',  u:'https://sketchfab.com/vr'},
  {t:'BabylonJS',     u:'https://playground.babylonjs.com/'},
  {t:'NASA Eyes',     u:'https://eyes.nasa.gov/apps/solar-system/'},
];

// ─── STYLES (scoped via prefix) ───────────────────────────────────────────────
const CSS = `
.cbxr-root { font-family: 'Courier New', monospace; background: #00080f; color: rgba(255,255,255,0.92); display: flex; flex-direction: column; height: 100%; min-height: 80vh; border-radius: 12px; overflow: hidden; border: 1px solid rgba(74,158,255,0.13); }
.cbxr-topbar { height: 48px; background: #010c1a; border-bottom: 1px solid rgba(74,158,255,0.13); display: flex; align-items: center; gap: 6px; padding: 0 10px; flex-shrink: 0; }
.cbxr-logo { font-size: 13px; font-weight: 900; color: #fff; white-space: nowrap; letter-spacing: -0.5px; flex-shrink: 0; }
.cbxr-logo em { color: #4a9eff; font-style: normal; }
.cbxr-ico { width: 26px; height: 26px; background: transparent; border: 1px solid rgba(74,158,255,0.13); border-radius: 6px; color: rgba(255,255,255,0.38); font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.14s; flex-shrink: 0; }
.cbxr-ico:hover { border-color: #4a9eff; color: #4a9eff; background: rgba(74,158,255,0.1); }
.cbxr-urlbar { flex: 1; background: #020e1f; border: 1px solid rgba(74,158,255,0.13); border-radius: 16px; padding: 5px 14px; color: rgba(255,255,255,0.92); font-size: 11px; font-family: 'Courier New', monospace; min-width: 0; transition: border 0.15s; outline: none; }
.cbxr-urlbar:focus { border-color: #4a9eff; }
.cbxr-vrbtn { padding: 5px 14px; background: #4a9eff; border: none; border-radius: 16px; color: #000a14; font-size: 10px; font-weight: 900; letter-spacing: 1px; text-transform: uppercase; font-family: 'Courier New', monospace; cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: all 0.15s; }
.cbxr-vrbtn:hover { background: #6ec8ff; }
.cbxr-vrbtn.exit { background: #ff3fa0; color: #fff; }
.cbxr-shell { flex: 1; display: flex; overflow: hidden; }
.cbxr-sb { width: 180px; background: #010c1a; border-right: 1px solid rgba(74,158,255,0.13); display: flex; flex-direction: column; flex-shrink: 0; overflow-y: auto; }
.cbxr-sblbl { font-size: 8px; letter-spacing: 3px; color: rgba(74,158,255,0.4); padding: 12px 12px 4px; text-transform: uppercase; }
.cbxr-ni { display: flex; align-items: center; gap: 8px; padding: 8px 12px; cursor: pointer; border-left: 2px solid transparent; transition: all 0.14s; font-size: 11px; color: rgba(255,255,255,0.38); white-space: nowrap; }
.cbxr-ni:hover { background: rgba(74,158,255,0.1); color: rgba(255,255,255,0.92); }
.cbxr-ni.on { background: rgba(74,158,255,0.1); border-left-color: #4a9eff; color: #4a9eff; }
.cbxr-nibdge { margin-left: auto; font-size: 8px; padding: 1px 5px; border-radius: 4px; background: rgba(0,232,150,0.13); color: #00e896; }
.cbxr-sbdiv { height: 1px; background: rgba(74,158,255,0.13); margin: 5px 12px; }
.cbxr-content { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 18px; }
.cbxr-content::-webkit-scrollbar { width: 4px; } .cbxr-content::-webkit-scrollbar-track { background: #010c1a; } .cbxr-content::-webkit-scrollbar-thumb { background: rgba(74,158,255,0.28); border-radius: 2px; }
.cbxr-banner { background: linear-gradient(135deg, #04162a 0%, #051b32 100%); border: 1px solid rgba(74,158,255,0.28); border-radius: 12px; padding: 22px 20px; margin-bottom: 18px; position: relative; overflow: hidden; }
.cbxr-ban-eye { font-size: 9px; letter-spacing: 3px; color: #4a9eff; text-transform: uppercase; margin-bottom: 7px; }
.cbxr-ban-t { font-size: 20px; font-weight: 900; color: #fff; letter-spacing: -0.5px; margin-bottom: 7px; line-height: 1.2; }
.cbxr-ban-d { font-size: 12px; color: rgba(255,255,255,0.6); margin-bottom: 14px; line-height: 1.6; font-style: italic; max-width: 480px; }
.cbxr-btnrow { display: flex; gap: 7px; flex-wrap: wrap; }
.cbxr-btn-p { padding: 7px 16px; background: #4a9eff; border: none; border-radius: 16px; color: #000a14; font-size: 10px; font-weight: 900; letter-spacing: 1px; text-transform: uppercase; font-family: 'Courier New', monospace; cursor: pointer; transition: all 0.14s; }
.cbxr-btn-p:hover { background: #6ec8ff; }
.cbxr-btn-o { padding: 7px 16px; background: transparent; border: 1px solid rgba(74,158,255,0.28); border-radius: 16px; color: #4a9eff; font-size: 10px; letter-spacing: 1px; text-transform: uppercase; font-family: 'Courier New', monospace; cursor: pointer; transition: all 0.14s; }
.cbxr-btn-o:hover { background: rgba(74,158,255,0.1); }
.cbxr-stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; margin-bottom: 18px; }
.cbxr-sc { background: #04162a; border: 1px solid rgba(74,158,255,0.13); border-radius: 8px; padding: 12px 14px; }
.cbxr-sn { font-size: 22px; font-weight: 900; letter-spacing: -1px; background: linear-gradient(135deg,#4a9eff,#a0d8ff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.cbxr-sl { font-size: 9px; color: rgba(255,255,255,0.38); letter-spacing: 1.5px; text-transform: uppercase; margin-top: 2px; }
.cbxr-sh { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 14px; flex-wrap: wrap; gap: 8px; }
.cbxr-stitle { font-size: 15px; font-weight: 900; color: #fff; letter-spacing: -0.5px; }
.cbxr-ssub { font-size: 11px; color: rgba(255,255,255,0.38); margin-top: 2px; font-style: italic; }
.cbxr-ftabs { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 13px; }
.cbxr-ft { padding: 4px 10px; background: transparent; border: 1px solid rgba(74,158,255,0.13); border-radius: 12px; font-size: 10px; letter-spacing: 1px; color: rgba(255,255,255,0.38); font-family: 'Courier New', monospace; cursor: pointer; transition: all 0.14s; text-transform: uppercase; }
.cbxr-ft:hover, .cbxr-ft.on { border-color: #4a9eff; color: #4a9eff; background: rgba(74,158,255,0.1); }
.cbxr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.cbxr-vc { background: #04162a; border: 1px solid rgba(74,158,255,0.13); border-radius: 8px; overflow: hidden; cursor: pointer; transition: border-color 0.16s, transform 0.16s, box-shadow 0.16s; display: flex; flex-direction: column; }
.cbxr-vc:hover { border-color: rgba(74,158,255,0.28); transform: translateY(-2px); box-shadow: 0 6px 24px rgba(0,0,0,0.4); }
.cbxr-thumb { width: 100%; height: 108px; background: #020e1f; overflow: hidden; position: relative; flex-shrink: 0; }
.cbxr-thumb img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s; display: block; }
.cbxr-vc:hover .cbxr-thumb img { transform: scale(1.05); }
.cbxr-play { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.2); opacity: 0; transition: opacity 0.16s; }
.cbxr-vc:hover .cbxr-play { opacity: 1; }
.cbxr-play-ring { width: 38px; height: 38px; background: rgba(74,158,255,0.92); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; color: #fff; }
.cbxr-ico-thumb { display: flex; align-items: center; justify-content: center; font-size: 32px; height: 100%; background: linear-gradient(135deg,#020e1f,#031528); }
.cbxr-body { padding: 10px; flex: 1; display: flex; flex-direction: column; gap: 5px; }
.cbxr-tags { display: flex; gap: 3px; flex-wrap: wrap; }
.cbxr-tag { font-size: 8px; letter-spacing: 1px; padding: 2px 5px; border-radius: 3px; font-weight: 700; text-transform: uppercase; }
.cbxr-tf { background: rgba(0,232,150,0.12); color: #00e896; }
.cbxr-tv { background: rgba(74,158,255,0.1); color: #4a9eff; }
.cbxr-tg { background: rgba(255,140,0,0.12); color: #ff8c00; }
.cbxr-tp { background: rgba(255,63,160,0.12); color: #ff3fa0; }
.cbxr-tc { background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.6); }
.cbxr-vc-title { font-size: 12px; font-weight: 700; color: #fff; line-height: 1.3; }
.cbxr-vc-desc { font-size: 10px; color: rgba(255,255,255,0.38); font-style: italic; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex: 1; }
.cbxr-foot { display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; border-top: 1px solid rgba(74,158,255,0.13); font-size: 9px; color: rgba(255,255,255,0.38); flex-shrink: 0; }
.cbxr-ab { padding: 3px 9px; background: #4a9eff; border: none; border-radius: 6px; color: #000a14; font-size: 9px; font-weight: 900; cursor: pointer; font-family: 'Courier New', monospace; transition: all 0.14s; text-transform: uppercase; }
.cbxr-ab:hover { background: #6ec8ff; }
.cbxr-abo { background: transparent; border: 1px solid rgba(74,158,255,0.28); color: #4a9eff; }
.cbxr-abo:hover { background: rgba(74,158,255,0.1); }
.cbxr-infobox { margin-top: 12px; padding: 10px 14px; background: #04162a; border: 1px solid rgba(74,158,255,0.13); border-left: 3px solid #4a9eff; border-radius: 8px; font-size: 10px; color: rgba(255,255,255,0.38); font-style: italic; line-height: 1.6; }
.cbxr-rlist { display: flex; flex-direction: column; gap: 7px; }
.cbxr-ri { background: #04162a; border: 1px solid rgba(74,158,255,0.13); border-radius: 8px; padding: 11px 14px; display: flex; align-items: center; gap: 11px; transition: all 0.14s; cursor: pointer; }
.cbxr-ri:hover { border-color: rgba(74,158,255,0.28); transform: translateX(2px); }
.cbxr-ri-ico { width: 36px; height: 36px; border-radius: 7px; background: #020e1f; display: flex; align-items: center; justify-content: center; font-size: 17px; flex-shrink: 0; border: 1px solid rgba(74,158,255,0.13); }
.cbxr-ri-name { font-size: 12px; font-weight: 700; color: #fff; margin-bottom: 2px; }
.cbxr-ri-desc { font-size: 10px; color: rgba(255,255,255,0.38); font-style: italic; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 380px; }
.cbxr-ri-url { font-size: 9px; color: #4a9eff; margin-top: 2px; }
.cbxr-bi { flex: 1; min-width: 160px; background: #020e1f; border: 1px solid rgba(74,158,255,0.13); border-radius: 16px; padding: 7px 14px; color: rgba(255,255,255,0.92); font-size: 11px; font-family: 'Courier New', monospace; outline: none; transition: border 0.15s; }
.cbxr-bi:focus { border-color: #4a9eff; }
.cbxr-go { padding: 7px 14px; background: #4a9eff; border: none; border-radius: 16px; color: #000a14; font-size: 10px; font-weight: 900; font-family: 'Courier New', monospace; cursor: pointer; transition: all 0.14s; }
.cbxr-go:hover { background: #6ec8ff; }
.cbxr-cb-btn { padding: 7px 11px; background: transparent; border: 1px solid rgba(74,158,255,0.28); border-radius: 16px; color: #4a9eff; font-size: 10px; font-family: 'Courier New', monospace; cursor: pointer; transition: all 0.14s; white-space: nowrap; }
.cbxr-cb-btn:hover { background: rgba(74,158,255,0.1); }
.cbxr-cb-btn.on { background: #4a9eff; color: #000a14; border-color: #4a9eff; }
.cbxr-split { display: none; gap: 3px; height: 320px; position: relative; margin-bottom: 10px; }
.cbxr-split.on { display: flex; }
.cbxr-eye { flex: 1; border-radius: 8px; overflow: hidden; }
.cbxr-eye iframe { width: 100%; height: 100%; border: none; }
.cbxr-div-line { position: absolute; left: 50%; top: 0; bottom: 0; width: 3px; background: #000; transform: translateX(-50%); z-index: 5; }
.cbxr-pmodal { position: fixed; inset: 0; background: rgba(0,0,0,0.93); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; }
.cbxr-pm-inner { width: 100%; max-width: 820px; background: #010c1a; border: 1px solid rgba(74,158,255,0.28); border-radius: 12px; overflow: hidden; }
.cbxr-pm-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid rgba(74,158,255,0.13); }
.cbxr-pm-title { font-size: 14px; font-weight: 700; color: #fff; }
.cbxr-pm-close { background: transparent; border: none; color: rgba(255,255,255,0.38); font-size: 18px; cursor: pointer; transition: color 0.14s; }
.cbxr-pm-close:hover { color: #fff; }
.cbxr-pm-vid { position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; background: #000; }
.cbxr-pm-vid iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none; }
.cbxr-pm-foot { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; flex-wrap: wrap; gap: 7px; }
.cbxr-pm-meta { font-size: 10px; color: rgba(255,255,255,0.38); }
.cbxr-game-wrap { background: #020e1f; border: 1px solid rgba(74,158,255,0.28); border-radius: 8px; overflow: hidden; position: relative; margin-bottom: 16px; }
.cbxr-ghud { position: absolute; top: 7px; left: 7px; right: 7px; display: flex; justify-content: space-between; pointer-events: none; gap: 5px; }
.cbxr-hstat { background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); padding: 3px 10px; border-radius: 7px; font-size: 10px; letter-spacing: 2px; color: #4a9eff; border: 1px solid rgba(74,158,255,0.2); }
.cbxr-govlay { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(0,6,16,0.88); gap: 9px; }
.cbxr-vrovlay { position: fixed; inset: 0; background: #000; z-index: 2000; display: flex; flex-direction: column; }
.cbxr-vr-sep { position: fixed; left: 50%; top: 0; bottom: 0; width: 3px; background: #000; transform: translateX(-50%); z-index: 2010; }
.cbxr-vr-nose { position: fixed; bottom: 0; left: 50%; width: 38px; height: 48px; background: #000; border-radius: 20px 20px 0 0; transform: translateX(-50%); z-index: 2010; }
.cbxr-vrpanel { position: fixed; top: 12px; right: 12px; display: flex; flex-direction: column; gap: 6px; z-index: 2020; }
.cbxr-vp-btn { padding: 6px 13px; background: rgba(0,0,0,0.65); border: 1px solid rgba(255,255,255,0.18); border-radius: 12px; font-size: 10px; color: rgba(255,255,255,0.65); font-family: 'Courier New', monospace; letter-spacing: 1px; cursor: pointer; transition: all 0.14s; backdrop-filter: blur(6px); text-transform: uppercase; }
.cbxr-vp-btn:hover { border-color: #4a9eff; color: #4a9eff; }
.cbxr-toast { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); padding: 7px 18px; background: rgba(74,158,255,0.15); border: 1px solid rgba(74,158,255,0.38); border-radius: 16px; font-size: 10px; letter-spacing: 2px; color: rgba(255,255,255,0.8); pointer-events: none; z-index: 3000; white-space: nowrap; text-transform: uppercase; transition: opacity 0.3s; }
`;

// ─── GAME ENGINE ─────────────────────────────────────────────────────────────
function createGameEngine(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.offsetWidth || 800, H = 300;
  canvas.width = W; canvas.height = H;
  let run = false, anim = null, score = 0, best = 0, lives = 3, wave = 1, wt = 500;
  let mx = W/2, my = H/2, cd = 0, flash = 0, multi = 1, shieldT = 0;
  let stars = [], rocks = [], bullets = [], parts = [], powerups = [];

  stars = Array.from({length: 120}, () => ({
    x: Math.random()*W, y: Math.random()*H,
    r: Math.random()*1.4+.3, s: Math.random()*.4+.1, b: Math.random()*.5+.5
  }));

  const spawnRock = () => {
    const side = Math.floor(Math.random()*4);
    let x, y;
    if(side===0){x=Math.random()*W;y=-30;}
    else if(side===1){x=W+30;y=Math.random()*H;}
    else if(side===2){x=Math.random()*W;y=H+30;}
    else{x=-30;y=Math.random()*H;}
    const spd=.55+Math.random()*1+wave*.08;
    const ang=Math.atan2(H/2-y,W/2-x)+(Math.random()-.5)*.8;
    const r=9+Math.random()*12;
    const n=5+Math.floor(Math.random()*4);
    const pts=Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n,d=r*(.6+Math.random()*.7);return{x:Math.cos(a)*d,y:Math.sin(a)*d};});
    const cols=['rgb(185,125,55)','rgb(155,152,138)','rgb(195,92,52)','rgb(115,148,170)'];
    rocks.push({x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,r,rot:0,rs:(Math.random()-.5)*.05,pts,col:cols[Math.floor(Math.random()*cols.length)]});
  };

  const spawnPowerup = () => {
    const types=[{type:'shield',col:'#00e896',icon:'🛡'},{type:'multi',col:'#ff8c00',icon:'×'},{type:'life',col:'#ff3fa0',icon:'♥'}];
    const p=types[Math.floor(Math.random()*types.length)];
    const x=Math.random()<.5?-12:W+12, y=Math.random()*H*.8+H*.1;
    const spd=.7+Math.random()*.4;
    const ang=Math.atan2(H/2-y,W/2-x);
    powerups.push({...p,x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,t:0});
  };

  const boom = (x,y,col) => {
    const m=col.match(/\d+/g)||['255','150','60'];
    const rgb=m.slice(0,3).join(',');
    for(let i=0;i<14;i++){const a=Math.random()*Math.PI*2,s=Math.random()*5+1;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,sz:Math.random()*3+.5,rgb});}
  };

  const shoot = () => {
    if(cd>0||!run) return;
    const dx=mx-W/2, dy=my-H/2, len=Math.hypot(dx,dy)||1;
    bullets.push({x:W/2,y:H/2,vx:(dx/len)*12,vy:(dy/len)*12,life:48});
    cd=7;
  };

  const updateHUD = (onHUD) => { onHUD({score, wave, lives}); };

  const update = (onHUD, onDie) => {
    if(cd>0) cd--;
    if(shieldT>0) shieldT--;
    wt--;
    if(wt<=0){wave++;wt=Math.max(90,500-wave*32);}
    const spawnRate=0.011+wave*0.004;
    if(Math.random()<spawnRate) spawnRock();
    if(Math.random()<0.003) spawnPowerup();
    stars.forEach(s=>{s.x-=s.s;if(s.x<0){s.x=W;s.y=Math.random()*H;}});
    bullets=bullets.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.life--;return b.life>0&&b.x>-10&&b.x<W+10&&b.y>-10&&b.y<H+10;});
    powerups=powerups.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.t++;return p.x>-30&&p.x<W+30&&p.y>-30&&p.y<H+30;});
    for(let i=rocks.length-1;i>=0;i--){
      const a=rocks[i];a.x+=a.vx;a.y+=a.vy;a.rot+=a.rs;
      if(a.x<-70||a.x>W+70||a.y<-70||a.y>H+70){
        rocks.splice(i,1);
        if(!shieldT){lives--;flash=.4;updateHUD(onHUD);if(lives<=0){run=false;if(best<score)best=score;onDie(score,wave,best);return;}}
        continue;
      }
      let hit=false;
      for(let j=bullets.length-1;j>=0;j--){const b=bullets[j];if(Math.hypot(b.x-a.x,b.y-a.y)<a.r+5){hit=true;bullets.splice(j,1);break;}}
      if(hit){boom(a.x,a.y,a.col);rocks.splice(i,1);score+=Math.round(10*wave*multi);multi=Math.min(8,multi+.1);updateHUD(onHUD);}
    }
    powerups.forEach((p,i)=>{if(Math.hypot(W/2-p.x,H/2-p.y)<22){powerups.splice(i,1);if(p.type==='shield')shieldT=280;else if(p.type==='multi')multi=Math.min(8,multi+2);else{lives=Math.min(5,lives+1);updateHUD(onHUD);}}});
    parts=parts.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.life-=.03;p.vx*=.93;p.vy*=.93;return p.life>0;});
    if(flash>0)flash=Math.max(0,flash-.05);
    multi=Math.max(1,multi-.002);
  };

  const draw = () => {
    ctx.fillStyle='#000a18';ctx.fillRect(0,0,W,H);
    stars.forEach(s=>{ctx.fillStyle=`rgba(${Math.round(180+s.b*60)},${Math.round(200+s.b*55)},255,${.2+s.b*.4})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();});
    powerups.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.t*.04);const a=.5+.5*Math.sin(p.t*.08);ctx.shadowColor=p.col;ctx.shadowBlur=10;ctx.strokeStyle=p.col;ctx.lineWidth=2;ctx.globalAlpha=a;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.stroke();ctx.fillStyle=p.col;ctx.font='11px monospace';ctx.textAlign='center';ctx.fillText(p.icon,0,4);ctx.restore();});
    bullets.forEach(b=>{ctx.shadowColor='#4a9eff';ctx.shadowBlur=8;ctx.fillStyle='#4a9eff';ctx.beginPath();ctx.arc(b.x,b.y,3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;});
    rocks.forEach(a=>{ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rot);ctx.strokeStyle=a.col;ctx.lineWidth=1.6;ctx.fillStyle=a.col.replace('rgb','rgba').replace(')',',0.07)');ctx.beginPath();a.pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();});
    parts.forEach(p=>{ctx.fillStyle=`rgba(${p.rgb},${p.life})`;ctx.beginPath();ctx.arc(p.x,p.y,p.sz,0,Math.PI*2);ctx.fill();});
    if(shieldT>0){const alpha=Math.min(1,shieldT/60)*.6;ctx.strokeStyle=`rgba(0,232,150,${alpha})`;ctx.lineWidth=2;ctx.shadowColor='#00e896';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(W/2,H/2,20,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;}
    const pulse=.7+.3*Math.sin(Date.now()*.006);
    ctx.strokeStyle=`rgba(74,158,255,${pulse})`;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(mx,my,12,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(mx-20,my);ctx.lineTo(mx-13,my);ctx.moveTo(mx+13,my);ctx.lineTo(mx+20,my);ctx.moveTo(mx,my-20);ctx.lineTo(mx,my-13);ctx.moveTo(mx,my+13);ctx.lineTo(mx,my+20);ctx.stroke();
    ctx.fillStyle=`rgba(74,158,255,${pulse*.5})`;ctx.beginPath();ctx.arc(mx,my,2.5,0,Math.PI*2);ctx.fill();
    if(flash>0){ctx.fillStyle=`rgba(255,40,40,${flash})`;ctx.fillRect(0,0,W,H);}
  };

  const tick = (onHUD, onDie) => {
    if(!run) return;
    anim=requestAnimationFrame(()=>tick(onHUD,onDie));
    update(onHUD, onDie);
    draw();
  };

  return {
    start(onHUD, onDie) {
      score=0;lives=3;wave=1;wt=500;multi=1;shieldT=0;rocks=[];bullets=[];parts=[];powerups=[];cd=0;flash=0;
      run=true;if(anim)cancelAnimationFrame(anim);tick(onHUD,onDie);
    },
    stop() { run=false; if(anim)cancelAnimationFrame(anim); },
    setAim(x,y) { mx=x; my=y; },
    shoot,
    getBest() { return best; },
    isRunning() { return run; },
  };
}

// ─── VR COSMOS (Three.js) ─────────────────────────────────────────────────────
let vrScene = null;

function buildVRScene(canvas) {
  if (!window.THREE) return null;
  const T = window.THREE;
  const rnd = new T.WebGLRenderer({canvas, antialias:true});
  rnd.setClearColor(0x000408); rnd.autoClear=false;
  rnd.setPixelRatio(Math.min(devicePixelRatio,2));
  rnd.setSize(window.innerWidth, window.innerHeight);
  const s=new T.Scene(); s.fog=new T.FogExp2(0x000208,.0002);
  const cam=new T.PerspectiveCamera(90,window.innerWidth/window.innerHeight,.05,3000);
  const camL=new T.PerspectiveCamera(90,1,.05,3000);
  const camR=new T.PerspectiveCamera(90,1,.05,3000);
  s.add(new T.AmbientLight(0x050810,1.2));
  const dl=new T.DirectionalLight(0xfff5e0,2);dl.position.set(80,50,-60);s.add(dl);
  s.add(Object.assign(new T.PointLight(0x2255ff,3,260),{position:{x:-65,y:35,z:-90}}));
  s.add(Object.assign(new T.PointLight(0xff2266,2,220),{position:{x:100,y:-20,z:-160}}));
  const SN=5000,SP=new Float32Array(SN*3),SK=new Float32Array(SN*3),SC=new T.Color();
  for(let i=0;i<SN;i++){const t=Math.random()*Math.PI*2,p=Math.acos(2*Math.random()-1),rad=80+Math.random()*900;SP[i*3]=rad*Math.sin(p)*Math.cos(t);SP[i*3+1]=rad*Math.sin(p)*Math.sin(t);SP[i*3+2]=rad*Math.cos(p);SC.setHSL(.57+Math.random()*.1,.2,.5+Math.random()*.45);SK[i*3]=SC.r;SK[i*3+1]=SC.g;SK[i*3+2]=SC.b;}
  const SG=new T.BufferGeometry();SG.setAttribute('position',new T.BufferAttribute(SP,3));SG.setAttribute('color',new T.BufferAttribute(SK,3));
  s.add(new T.Points(SG,new T.PointsMaterial({size:.5,vertexColors:true,sizeAttenuation:true})));
  const planets=[];
  const addP=(r,col,em,pos,rings=false)=>{const m=new T.Mesh(new T.SphereGeometry(r,32,32),new T.MeshPhongMaterial({color:col,emissive:em,emissiveIntensity:.18,shininess:55}));m.position.set(...pos);if(rings){const rg=new T.Mesh(new T.TorusGeometry(r*1.7,r*.09,4,70),new T.MeshPhongMaterial({color:0xccbb99,transparent:true,opacity:.6,side:T.DoubleSide}));rg.rotation.x=1.15;m.add(rg);}s.add(m);planets.push(m);return m;};
  addP(20,0x1a5090,0x040e20,[0,-8,-80],false);
  addP(12,0xc89060,0x3a1808,[120,16,-165],true);
  addP(7,0xaa2211,0x480606,[-88,26,-130]);
  addP(10,0xaacce0,0x1a3040,[50,-32,-200]);
  addP(16,0x553399,0x180828,[-160,8,-380],true);

  let stereo=true, drag=false, last={x:0,y:0}, manYaw=0, manPitch=0, autoYaw=0;
  const _q=new T.Quaternion(),_e=new T.Euler(),_q1=new T.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5)),_r=new T.Vector3();

  canvas.addEventListener('mousedown',e=>{drag=true;last={x:e.clientX,y:e.clientY};});
  canvas.addEventListener('mousemove',e=>{if(!drag)return;manYaw-=(e.clientX-last.x)*.004;manPitch=Math.max(-1.4,Math.min(1.4,manPitch-(e.clientY-last.y)*.004));autoYaw=0;last={x:e.clientX,y:e.clientY};});
  canvas.addEventListener('mouseup',()=>drag=false);
  canvas.addEventListener('touchstart',e=>{drag=true;const t=e.touches[0];last={x:t.clientX,y:t.clientY};},{passive:true});
  canvas.addEventListener('touchmove',e=>{if(!drag)return;const t=e.touches[0];manYaw-=(t.clientX-last.x)*.004;manPitch=Math.max(-1.4,Math.min(1.4,manPitch-(t.clientY-last.y)*.004));autoYaw=0;last={x:t.clientX,y:t.clientY};},{passive:true});
  canvas.addEventListener('touchend',()=>drag=false,{passive:true});

  let run=true,_anim=null;
  const loop=(t)=>{
    if(!run)return;_anim=requestAnimationFrame(loop);
    const T2=t*.001;
    if(planets[0])planets[0].rotation.y=T2*.09;
    if(planets[1])planets[1].rotation.y=T2*.055;
    if(!drag)autoYaw+=.0007;
    _e.set(manPitch,manYaw+(drag?0:autoYaw),0,'YXZ');
    cam.quaternion.setFromEuler(_e);
    const W=window.innerWidth,H=window.innerHeight;
    rnd.setSize(W,H);
    rnd.clear();
    if(stereo){
      _r.set(1,0,0).applyQuaternion(cam.quaternion);
      camL.quaternion.copy(cam.quaternion);camL.position.copy(cam.position);camL.position.addScaledVector(_r,-1.4);
      camL.aspect=(W/2)/H;camL.fov=90;camL.updateProjectionMatrix();
      camR.quaternion.copy(cam.quaternion);camR.position.copy(cam.position);camR.position.addScaledVector(_r,1.4);
      camR.aspect=(W/2)/H;camR.fov=90;camR.updateProjectionMatrix();
      rnd.setScissorTest(true);
      rnd.setScissor(0,0,W/2,H);rnd.setViewport(0,0,W/2,H);rnd.render(s,camL);
      rnd.setScissor(W/2,0,W/2,H);rnd.setViewport(W/2,0,W/2,H);rnd.render(s,camR);
      rnd.setScissorTest(false);
    } else {cam.aspect=W/H;cam.updateProjectionMatrix();rnd.setViewport(0,0,W,H);rnd.render(s,cam);}
  };
  loop(0);
  return {
    stop(){run=false;if(_anim)cancelAnimationFrame(_anim);},
    toggleStereo(){stereo=!stereo;return stereo;},
    isStereo(){return stereo;}
  };
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function VRBrowser() {
  const [page, setPage] = useState('home');
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [movieModal, setMovieModal] = useState(null);
  const [browserUrl, setBrowserUrl] = useState('https://aframe.io/examples/');
  const [iframeUrl, setIframeUrl] = useState('https://aframe.io/examples/');
  const [cbMode, setCbMode] = useState(false);
  const [vrOpen, setVrOpen] = useState(false);
  const [vrStereo, setVrStereo] = useState(true);
  const [toast, setToast] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [gameRunning, setGameRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gameScore, setGameScore] = useState(0);
  const [gameWave, setGameWave] = useState(1);
  const [gameLives, setGameLives] = useState(3);
  const [gameBest, setGameBest] = useState(0);
  const [faves, setFaves] = useState(() => JSON.parse(localStorage.getItem('cbxr_f') || '[]'));
  const [urlInput, setUrlInput] = useState('');
  const gameRef = useRef(null);
  const gameEngineRef = useRef(null);
  const vrCanvasRef = useRef(null);
  const vrSceneRef = useRef(null);
  const toastTimer = useRef(null);
  const gameInitialized = useRef(false);

  const showToast = useCallback((msg) => {
    setToast(msg); setToastVisible(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), 2600);
  }, []);

  const navTo = (p) => { setPage(p); setFilter('All'); setQuery(''); setGameRunning(false); setGameOver(false); };

  // Game
  const startGame = useCallback(() => {
    if (!gameRef.current) return;
    if (!gameEngineRef.current || !gameInitialized.current) {
      gameEngineRef.current = createGameEngine(gameRef.current);
      gameInitialized.current = true;
      const r = gameRef.current.getBoundingClientRect();
      const onMove = e => { gameEngineRef.current.setAim(e.clientX - r.left, e.clientY - r.top); };
      const onTouch = e => { const t = e.touches[0]; gameEngineRef.current.setAim(t.clientX - r.left, t.clientY - r.top); };
      gameRef.current.addEventListener('mousemove', onMove);
      gameRef.current.addEventListener('touchmove', onTouch, {passive:true});
      gameRef.current.addEventListener('click', () => gameEngineRef.current.shoot());
      gameRef.current.addEventListener('touchstart', (e) => { e.preventDefault(); const t=e.touches[0]; gameEngineRef.current.setAim(t.clientX-r.left,t.clientY-r.top); gameEngineRef.current.shoot(); }, {passive:false});
    }
    setGameOver(false); setGameRunning(true);
    setGameScore(0); setGameWave(1); setGameLives(3);
    gameEngineRef.current.start(
      ({score,wave,lives}) => { setGameScore(score); setGameWave(wave); setGameLives(lives); },
      (score, wave, best) => { setGameOver(true); setGameRunning(false); setGameScore(score); setGameBest(best); }
    );
  }, []);

  const stopGame = useCallback(() => {
    if (gameEngineRef.current) gameEngineRef.current.stop();
    setGameRunning(false); setGameOver(true);
  }, []);

  // VR
  useEffect(() => {
    if (vrOpen && vrCanvasRef.current && !vrSceneRef.current) {
      const loadThree = () => {
        if (window.THREE) {
          vrSceneRef.current = buildVRScene(vrCanvasRef.current);
        } else {
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
          s.onload = () => { vrSceneRef.current = buildVRScene(vrCanvasRef.current); };
          document.head.appendChild(s);
        }
      };
      loadThree();
    }
    if (!vrOpen && vrSceneRef.current) {
      vrSceneRef.current.stop();
      vrSceneRef.current = null;
    }
  }, [vrOpen]);

  const toggleVR = () => {
    setVrOpen(v => !v);
    showToast(vrOpen ? 'Exited VR mode' : 'Drag to look around');
  };

  const toggleStereo = () => {
    if (vrSceneRef.current) {
      const s = vrSceneRef.current.toggleStereo();
      setVrStereo(s);
      showToast(s ? 'Cardboard stereo mode' : 'Mono preview mode');
    }
  };

  const saveFave = (title, url, type, ico='⭐') => {
    if (faves.find(f => f.url === url)) { showToast('Already in favorites'); return; }
    const nf = [...faves, {title, url, type, ico}];
    setFaves(nf); localStorage.setItem('cbxr_f', JSON.stringify(nf));
    showToast('★ Saved to favorites');
  };

  const loadBrowserUrl = (url) => {
    const full = url.startsWith('http') ? url : 'https://' + url;
    setIframeUrl(full); setBrowserUrl(full);
  };

  // ── Helpers
  const cats = (list) => ['All', ...new Set(list.map(i => i.cat))];
  const filtered = (list, key) => query ? list.filter(i => (i[key]||'').toLowerCase().includes(query) || (i.desc||'').toLowerCase().includes(query) || (i.cat||'').toLowerCase().includes(query)) : (filter==='All' ? list : list.filter(i => i.cat===filter));

  // ── Render sections
  const MovieCard = ({m}) => (
    <div className="cbxr-vc" onClick={()=>setMovieModal(m)}>
      <div className="cbxr-thumb">
        <img src={`https://img.youtube.com/vi/${m.id}/mqdefault.jpg`} alt="" loading="lazy" onError={e=>e.target.style.opacity='.1'}/>
        <div className="cbxr-play"><div className="cbxr-play-ring">▶</div></div>
      </div>
      <div className="cbxr-body">
        <div className="cbxr-tags"><span className="cbxr-tag cbxr-tf">FREE</span><span className="cbxr-tag cbxr-tv">360° VR</span><span className="cbxr-tag cbxr-tc">{m.cat}</span></div>
        <div className="cbxr-vc-title">{m.title}</div>
        <div className="cbxr-vc-desc">{m.desc}</div>
      </div>
      <div className="cbxr-foot"><span>{m.src}</span><button className="cbxr-ab" onClick={e=>{e.stopPropagation();setMovieModal(m);}}>▶ Watch</button></div>
    </div>
  );

  const GameCard = ({g}) => (
    <div className="cbxr-vc" onClick={()=>window.open(g.url,'_blank')}>
      <div className="cbxr-thumb"><div className="cbxr-ico-thumb">{g.ico}</div></div>
      <div className="cbxr-body">
        <div className="cbxr-tags"><span className="cbxr-tag cbxr-tf">FREE</span><span className="cbxr-tag cbxr-tg">{g.cat}</span><span className="cbxr-tag cbxr-tv">{g.plat}</span></div>
        <div className="cbxr-vc-title">{g.title}</div>
        <div className="cbxr-vc-desc">{g.desc}</div>
      </div>
      <div className="cbxr-foot"><span>{g.url.replace('https://','').split('/')[0]}</span><button className="cbxr-ab" onClick={e=>{e.stopPropagation();window.open(g.url,'_blank');}}>▶ Play</button></div>
    </div>
  );

  const ToolCard = ({t}) => (
    <div className="cbxr-vc" onClick={()=>window.open(t.url,'_blank')}>
      <div className="cbxr-thumb"><div className="cbxr-ico-thumb">{t.ico}</div></div>
      <div className="cbxr-body">
        <div className="cbxr-tags"><span className="cbxr-tag cbxr-tf">FREE</span><span className="cbxr-tag cbxr-tp">{t.cat}</span></div>
        <div className="cbxr-vc-title">{t.name}</div>
        <div className="cbxr-vc-desc">{t.desc}</div>
      </div>
      <div className="cbxr-foot"><span>{t.url.replace('https://','').split('/')[0]}</span><button className="cbxr-ab" onClick={e=>{e.stopPropagation();window.open(t.url,'_blank');}}>↗ Visit</button></div>
    </div>
  );

  const FilterTabs = ({list}) => (
    <div className="cbxr-ftabs">
      {cats(list).map(c=>(
        <button key={c} className={`cbxr-ft${c===filter&&!query?' on':''}`} onClick={()=>{setFilter(c);setQuery('');}}>
          {c}
        </button>
      ))}
    </div>
  );

  // ── Pages
  const renderHome = () => (
    <>
      <div className="cbxr-banner">
        <div className="cbxr-ban-eye">🚀 CardboardXR — PenGame VR Hub — Free Edition</div>
        <div className="cbxr-ban-t">Your All-In-One Portal<br/>to Free Virtual Reality</div>
        <div className="cbxr-ban-d">360° VR movies, WebXR games, dev tools and learning resources — all completely free. Drop your phone in a Cardboard viewer and step into another world.</div>
        <div className="cbxr-btnrow">
          <button className="cbxr-btn-p" onClick={toggleVR}>⬡ Enter VR Mode</button>
          <button className="cbxr-btn-o" onClick={()=>navTo('movies')}>🎬 Movies</button>
          <button className="cbxr-btn-o" onClick={()=>navTo('games')}>🎮 Games</button>
          <button className="cbxr-btn-o" onClick={()=>navTo('tools')}>🔧 Tools</button>
        </div>
      </div>
      <div className="cbxr-stats">
        <div className="cbxr-sc"><div className="cbxr-sn">{MOVIES.length}</div><div className="cbxr-sl">Free Movies</div></div>
        <div className="cbxr-sc"><div className="cbxr-sn">{GAMES.length}</div><div className="cbxr-sl">Free Games</div></div>
        <div className="cbxr-sc"><div className="cbxr-sn">{TOOLS.length}</div><div className="cbxr-sl">Free Tools</div></div>
        <div className="cbxr-sc"><div className="cbxr-sn">{RESOURCES.length}</div><div className="cbxr-sl">Resources</div></div>
      </div>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🎬 Featured Movies</div><div className="cbxr-ssub">Free 360° YouTube VR</div></div><button className="cbxr-btn-o" onClick={()=>navTo('movies')}>See all {MOVIES.length} →</button></div>
      <div className="cbxr-grid" style={{marginBottom:20}}>{MOVIES.slice(0,4).map(m=><MovieCard key={m.id} m={m}/>)}</div>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🎮 Featured Games</div><div className="cbxr-ssub">Zero downloads required</div></div><button className="cbxr-btn-o" onClick={()=>navTo('games')}>See all {GAMES.length} →</button></div>
      <div className="cbxr-grid" style={{marginBottom:20}}>{GAMES.slice(0,4).map(g=><GameCard key={g.title} g={g}/>)}</div>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🔧 Featured Tools</div><div className="cbxr-ssub">Professional-grade, all free</div></div><button className="cbxr-btn-o" onClick={()=>navTo('tools')}>See all {TOOLS.length} →</button></div>
      <div className="cbxr-grid">{TOOLS.slice(0,4).map(t=><ToolCard key={t.name} t={t}/>)}</div>
    </>
  );

  const renderMovies = () => (
    <>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🎬 Free VR Movies</div><div className="cbxr-ssub">360° YouTube VR — Cardboard compatible</div></div></div>
      <FilterTabs list={MOVIES}/>
      <div className="cbxr-grid">{filtered(MOVIES,'title').map(m=><MovieCard key={m.id} m={m}/>)}</div>
      <div className="cbxr-infobox">📺 Videos stream via YouTube 360° — drag to look around. On mobile, tap <strong style={{color:'#4a9eff'}}>📦 Cardboard VR</strong> for split-screen.</div>
    </>
  );

  const renderGames = () => (
    <>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🎮 Free VR Games</div><div className="cbxr-ssub">Built-in arcade + browser WebXR</div></div></div>
      <div style={{marginBottom:18}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:7,marginBottom:9}}>
          <div><div style={{fontSize:13,fontWeight:900,color:'#fff'}}>⚡ Void Defender — Play Now</div><div style={{fontSize:10,color:'rgba(255,255,255,0.38)',fontStyle:'italic'}}>Built-in arcade · click/tap to shoot</div></div>
          <div className="cbxr-btnrow">
            <button className="cbxr-btn-p" onClick={startGame}>▶ {gameRunning?'Restart':'Start'}</button>
            {gameRunning && <button className="cbxr-btn-o" onClick={stopGame}>■ Stop</button>}
          </div>
        </div>
        <div className="cbxr-game-wrap">
          <canvas ref={gameRef} style={{display:'block',width:'100%',cursor:'crosshair'}} height={300}/>
          <div className="cbxr-ghud">
            <span className="cbxr-hstat">SCORE: {gameScore.toLocaleString()}</span>
            <span className="cbxr-hstat">WAVE {gameWave}</span>
            <span className="cbxr-hstat">{'♥'.repeat(Math.max(0,Math.min(5,gameLives)))||'—'}</span>
          </div>
          {!gameRunning && (
            <div className="cbxr-govlay">
              <div style={{fontSize:22,fontWeight:900,color:'#fff',letterSpacing:-1}}>{gameOver?'GAME OVER':'VOID DEFENDER'}</div>
              <div style={{fontSize:11,color:'rgba(255,255,255,0.38)',fontStyle:'italic'}}>{gameOver?`Wave ${gameWave} · Score: ${gameScore.toLocaleString()}`:'Defend the station from asteroids'}</div>
              {gameBest>0 && <div style={{fontSize:11,color:'#4a9eff',letterSpacing:2}}>Best: {gameBest.toLocaleString()}</div>}
              <button className="cbxr-btn-p" onClick={startGame} style={{marginTop:8}}>▶ {gameOver?'PLAY AGAIN':'LAUNCH MISSION'}</button>
            </div>
          )}
        </div>
      </div>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">Browser VR Games</div><div className="cbxr-ssub">Run right in your browser</div></div><FilterTabs list={GAMES}/></div>
      <div className="cbxr-grid">{filtered(GAMES,'title').map(g=><GameCard key={g.title} g={g}/>)}</div>
    </>
  );

  const renderTools = () => (
    <>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🔧 Free VR Tools</div><div className="cbxr-ssub">Pro-grade tools for building VR</div></div></div>
      <FilterTabs list={TOOLS}/>
      <div className="cbxr-grid">{filtered(TOOLS,'name').map(t=><ToolCard key={t.name} t={t}/>)}</div>
    </>
  );

  const renderResources = () => (
    <>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">📚 Free VR Resources</div><div className="cbxr-ssub">Docs, tutorials, communities</div></div></div>
      <FilterTabs list={RESOURCES}/>
      <div className="cbxr-rlist">
        {filtered(RESOURCES,'name').map(r=>(
          <div key={r.name} className="cbxr-ri" onClick={()=>window.open(r.url,'_blank')}>
            <div className="cbxr-ri-ico">{r.ico}</div>
            <div style={{flex:1,minWidth:0}}>
              <div className="cbxr-ri-name">{r.name} <span style={{fontSize:9,color:'rgba(255,255,255,0.38)',fontWeight:400}}>{r.cat}</span></div>
              <div className="cbxr-ri-desc">{r.desc}</div>
              <div className="cbxr-ri-url">{r.url.replace('https://','').split('/')[0]}</div>
            </div>
            <div style={{color:'rgba(255,255,255,0.38)',fontSize:13}}>↗</div>
          </div>
        ))}
      </div>
    </>
  );

  const renderBrowser = () => (
    <>
      <div className="cbxr-sh"><div><div className="cbxr-stitle">🌐 VR Browser</div><div className="cbxr-ssub">Browse WebXR with Cardboard split-screen</div></div></div>
      <div style={{display:'flex',gap:7,alignItems:'center',marginBottom:10,flexWrap:'wrap'}}>
        <input className="cbxr-bi" value={browserUrl} onChange={e=>setBrowserUrl(e.target.value)} onKeyDown={e=>e.key==='Enter'&&loadBrowserUrl(browserUrl)} placeholder="Enter any URL…"/>
        <button className="cbxr-go" onClick={()=>loadBrowserUrl(browserUrl)}>GO</button>
        <button className={`cbxr-cb-btn${cbMode?' on':''}`} onClick={()=>{setCbMode(v=>!v);showToast(cbMode?'Normal view':'Cardboard split-screen active');}}>
          {cbMode?'🌐 Normal':'📦 Cardboard'}
        </button>
        <button className="cbxr-cb-btn" onClick={()=>window.open(iframeUrl,'_blank')}>↗ New Tab</button>
      </div>
      {cbMode ? (
        <div className="cbxr-split on">
          <div className="cbxr-eye"><iframe src={iframeUrl} allow="autoplay;fullscreen;xr-spatial-tracking;gyroscope;accelerometer" allowFullScreen/></div>
          <div className="cbxr-div-line"/>
          <div className="cbxr-eye"><iframe src={iframeUrl} allow="autoplay;fullscreen;xr-spatial-tracking;gyroscope;accelerometer" allowFullScreen/></div>
        </div>
      ) : (
        <iframe src={iframeUrl} style={{width:'100%',height:'calc(100vh - 320px)',minHeight:340,border:'none',borderRadius:8,display:'block',background:'#020e1f'}} allow="autoplay;fullscreen;xr-spatial-tracking;gyroscope;accelerometer" allowFullScreen/>
      )}
      <div style={{marginTop:10,marginBottom:6}}>
        <div style={{fontSize:9,letterSpacing:2,color:'rgba(255,255,255,0.38)',textTransform:'uppercase',marginBottom:7}}>VR-Ready Sites</div>
        <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
          {QUICKLINKS.map(l=><button key={l.t} className="cbxr-ab cbxr-abo" onClick={()=>loadBrowserUrl(l.u)}>{l.t}</button>)}
        </div>
      </div>
      <div className="cbxr-infobox">⚠ Many sites block iframe loading (X-Frame-Options). Use <strong style={{color:'#4a9eff'}}>↗ New Tab</strong> if a page won't load. Best with A-Frame demos, Three.js examples, and WebXR-first apps.</div>
    </>
  );

  const renderFaves = () => faves.length === 0 ? (
    <div style={{textAlign:'center',padding:'60px 20px',color:'rgba(255,255,255,0.38)'}}>
      <div style={{fontSize:42,marginBottom:12}}>⭐</div>
      <div style={{fontSize:14,marginBottom:5}}>No favorites yet</div>
      <div style={{fontSize:11,fontStyle:'italic'}}>Save movies, games, and tools while browsing</div>
      <button className="cbxr-btn-o" onClick={()=>navTo('movies')} style={{marginTop:14}}>Browse Movies →</button>
    </div>
  ) : (
    <>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
        <div className="cbxr-stitle">⭐ Favorites ({faves.length})</div>
        <button className="cbxr-btn-o" style={{fontSize:9}} onClick={()=>{if(confirm('Clear all?')){setFaves([]);localStorage.removeItem('cbxr_f');}}}>Clear All</button>
      </div>
      <div className="cbxr-grid">
        {faves.map((f,i)=>(
          <div key={i} className="cbxr-vc" onClick={()=>window.open(f.url,'_blank')}>
            <div className="cbxr-thumb"><div className="cbxr-ico-thumb">{f.ico}</div></div>
            <div className="cbxr-body"><div className="cbxr-tags"><span className="cbxr-tag cbxr-tf">{f.type}</span></div><div className="cbxr-vc-title">{f.title}</div><div className="cbxr-vc-desc">{f.url}</div></div>
            <div className="cbxr-foot"><span>saved</span><button className="cbxr-ab" onClick={e=>{e.stopPropagation();window.open(f.url,'_blank');}}>↗ Open</button></div>
          </div>
        ))}
      </div>
    </>
  );

  const pages = {home:renderHome,movies:renderMovies,games:renderGames,tools:renderTools,resources:renderResources,browser:renderBrowser,faves:renderFaves};

  const SideItem = ({s, label, badge, onClick}) => (
    <div className={`cbxr-ni${page===s?' on':''}`} onClick={onClick||(() => navTo(s))}>
      <span style={{fontSize:14,width:18,textAlign:'center',flexShrink:0}}>{label.split(' ')[0]}</span>
      {label.split(' ').slice(1).join(' ')}
      {badge && <span className="cbxr-nibdge">{badge}</span>}
    </div>
  );

  return (
    <>
      <style>{CSS}</style>

      {/* VR overlay */}
      {vrOpen && (
        <div className="cbxr-vrovlay">
          <canvas ref={vrCanvasRef} style={{display:'block',width:'100%',flex:1}}/>
          {vrStereo && <><div className="cbxr-vr-sep"/><div className="cbxr-vr-nose"/></>}
          <div className="cbxr-vrpanel">
            <button className="cbxr-vp-btn" onClick={toggleVR}>✕ Exit VR</button>
            <button className="cbxr-vp-btn" onClick={toggleStereo}>{vrStereo?'⊟ Mono Mode':'⊞ Cardboard Mode'}</button>
            <div style={{fontSize:9,color:'rgba(255,255,255,0.35)',letterSpacing:1,padding:'2px 4px',textTransform:'uppercase'}}>Drag to look</div>
          </div>
        </div>
      )}

      {/* Movie modal */}
      {movieModal && (
        <div className="cbxr-pmodal" onClick={()=>setMovieModal(null)}>
          <div className="cbxr-pm-inner" onClick={e=>e.stopPropagation()}>
            <div className="cbxr-pm-head">
              <span className="cbxr-pm-title">{movieModal.title}</span>
              <button className="cbxr-pm-close" onClick={()=>setMovieModal(null)}>✕</button>
            </div>
            <div className="cbxr-pm-vid">
              <iframe src={`https://www.youtube.com/embed/${movieModal.id}?autoplay=1&rel=0`} allow="autoplay;fullscreen" allowFullScreen/>
            </div>
            <div className="cbxr-pm-foot">
              <span className="cbxr-pm-meta">{movieModal.src} · YouTube 360° VR · Free</span>
              <div className="cbxr-btnrow">
                <button className="cbxr-btn-o" onClick={()=>window.open(`https://www.youtube.com/watch?v=${movieModal.id}`,'_blank')}>↗ YouTube</button>
                <button className="cbxr-btn-o" onClick={()=>saveFave(movieModal.title,`https://www.youtube.com/watch?v=${movieModal.id}`,'Movie','🎬')}>★ Save</button>
                <button className="cbxr-btn-p" onClick={()=>window.open(`https://www.youtube.com/watch?v=${movieModal.id}&vr=1`,'_blank')}>📦 Cardboard VR</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <div className="cbxr-toast" style={{opacity:toastVisible?1:0}}>{toast}</div>}

      <div className="cbxr-root">
        {/* Top bar */}
        <div className="cbxr-topbar">
          <div className="cbxr-logo"><em>Cardboard</em>XR</div>
          <button className="cbxr-ico" title="Back" onClick={()=>history.back()}>◀</button>
          <button className="cbxr-ico" title="Forward" onClick={()=>history.forward()}>▶</button>
          <input className="cbxr-urlbar" value={urlInput} onChange={e=>setUrlInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){navTo('browser');setTimeout(()=>loadBrowserUrl(urlInput||'https://aframe.io/examples/'),100);}}} placeholder="Enter URL or search…"/>
          <input style={{width:140,background:'#020e1f',border:'1px solid rgba(74,158,255,0.13)',borderRadius:14,padding:'5px 12px',color:'rgba(255,255,255,0.92)',fontSize:11,fontFamily:'Courier New,monospace',outline:'none'}} value={query} onChange={e=>setQuery(e.target.value)} placeholder="🔍 Search…"/>
          <button className={`cbxr-vrbtn${vrOpen?' exit':''}`} onClick={toggleVR}>{vrOpen?'✕ EXIT VR':'⬡ ENTER VR'}</button>
        </div>

        <div className="cbxr-shell">
          {/* Sidebar */}
          <nav className="cbxr-sb">
            <div className="cbxr-sblbl">Explore</div>
            <SideItem s="home" label="🏠 Home"/>
            <SideItem s="movies" label="🎬 VR Movies" badge="FREE"/>
            <SideItem s="games" label="🎮 VR Games" badge="FREE"/>
            <SideItem s="tools" label="🔧 VR Tools" badge="FREE"/>
            <SideItem s="resources" label="📚 Resources"/>
            <div className="cbxr-sbdiv"/>
            <div className="cbxr-sblbl">Browser</div>
            <SideItem s="browser" label="🌐 VR Browser"/>
            <SideItem s="faves" label="⭐ Favorites"/>
            <div className="cbxr-sbdiv"/>
            <div className="cbxr-sblbl">Quick Launch</div>
            {QUICKLINKS.map(l=>(
              <div key={l.t} className="cbxr-ni" onClick={()=>{navTo('browser');setTimeout(()=>loadBrowserUrl(l.u),100);}}>
                <span style={{fontSize:13,width:18,textAlign:'center'}}>▶</span>{l.t}
              </div>
            ))}
          </nav>

          {/* Content */}
          <div className="cbxr-content">
            {(pages[page] || renderHome)()}
          </div>
        </div>
      </div>
    </>
  );
}