const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/load-game-BWJBFU3Q.js","assets/game-world-BNPEnjix.js","assets/rolldown-runtime-XKyaHtl9.js","assets/Geometry-B22vqbiM.js","assets/init-1MVy58CC.js","assets/canvasUtils-BX_N3neB.js","assets/CanvasRenderer-ZZtYNN4K.js","assets/RenderTargetSystem-CGip51Xh.js","assets/getTextureBatchBindGroup-DepSI-Au.js"])))=>i.map(i=>d[i]);
import{C as e,Ct as t,D as n,Dt as r,E as i,F as a,L as o,M as s,O as c,R as l,Rt as u,S as d,T as f,X as p,_ as m,a as ee,b as h,ct as g,d as _,dt as te,et as v,f as y,ft as b,h as x,j as S,l as C,m as w,n as T,ot as E,p as D,qt as O,r as k,s as A,u as j,v as M,vt as N,x as P,xt as F,yt as I,z as L}from"./game-world-BNPEnjix.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function R(e,t){return z(e,t)}var z=c(class extends n{element;lastListenerMetaData;isPartDisconnected=!1;constructor(e){super(e),this.element=h(e,`listen`)}resetListener(e){this.removeCurrentListener(),this.lastListenerMetaData=e,this.isConnected&&this.addCurrentListener()}addCurrentListener(){this.lastListenerMetaData&&this.element.addEventListener(this.lastListenerMetaData.eventType,this.lastListenerMetaData.listener)}removeCurrentListener(){this.lastListenerMetaData&&this.element.removeEventListener(this.lastListenerMetaData.eventType,this.lastListenerMetaData.listener)}isMidDispatchDisconnect(e){return!this.element.isConnected&&e.composedPath().some(e=>e instanceof Node&&e.isConnected)}createListenerMetaData(e,t){return{eventType:e,callback:t,listener:e=>{if(!this.isPartDisconnected||this.isMidDispatchDisconnect(e))return this.lastListenerMetaData?.callback(e)}}}render(e,t){let n=typeof e==`string`?e:e.type;if(typeof n!=`string`)throw TypeError(`Cannot listen to an event with a name that is not a string. Given event name: '${String(n)}'`);return this.lastListenerMetaData&&this.lastListenerMetaData.eventType===n?this.lastListenerMetaData.callback=t:this.resetListener(this.createListenerMetaData(n,t)),s}disconnected(){this.isPartDisconnected=!0}reconnected(){this.isPartDisconnected=!1,this.addCurrentListener()}}),ne=e`
    /* iOS Safari */
    -webkit-touch-callout: none;
    /* Safari */
    -webkit-user-select: none;
    /* Non-prefixed version, currently supported by Chrome, Edge, Opera and Firefox */
    user-select: none;
`,B=class extends O()(`local-storage-client-all-values-event`){},V=class{shapes;options;listenTarget=new F;keyEvents;get AllValuesType(){throw Error(`Cannot use AllValuesType as a runtime value. It is a type only.`)}get ValueType(){throw Error(`Cannot use ValueType as a runtime value. It is a type only.`)}constructor(e,t={}){this.shapes=e,this.options=t,this.storeName=t.storeName||`local-storage-client`,this.keyEvents=v(e,e=>class extends O()(`local-storage-client-${String(e)}-event`){}),this.get=v(this.shapes,e=>(t={})=>this.getAllValues(t)[e]),this.listen=v(this.shapes,e=>t=>this.listenTarget.listen(this.keyEvents[e],async e=>{await t(e.detail)})),this.set=v(this.shapes,e=>t=>{a(t,this.shapes[e],{allowExtraKeys:!0},`LocalStorageClient: Invalid value for key '${String(e)}'.`);let n=this.getAllValues();return n[e]=t,globalThis.localStorage.setItem(this.storeName,JSON.stringify(n)),this.listenTarget.dispatch(new B({detail:n})),this.listenTarget.dispatch(new this.keyEvents[e]({detail:t})),t}),this.delete=v(this.shapes,e=>()=>{let t=this.getAllValues();delete t[e],globalThis.localStorage.setItem(this.storeName,JSON.stringify(t)),this.listenTarget.dispatch(new B({detail:t})),this.listenTarget.dispatch(new this.keyEvents[e]({detail:void 0}))})}storeName;getAllValues({throwErrorOnFailure:e=!1}={}){return b(()=>{let t=JSON.parse(globalThis.localStorage.getItem(this.storeName)||`{}`);return g(t,(t,n)=>{let r=this.shapes[t];if(r){if(e)a(n,r,{allowExtraKeys:!0});else if(!o(n,r,{allowExtraKeys:!0}))return;return{key:t,value:n}}})},{handleError:t=>{if(e)throw u(t,`LocalStorageClient: store '${this.storeName}' is corrupt and cannot be loaded.`);return{}}})}listenToAllValues(e){return this.listenTarget.listen(B,async t=>{await e(t.detail)})}listen;get;set;delete;clear(){globalThis.localStorage.removeItem(this.storeName)}destroy(){this.listenTarget.destroy()}};function H(e){return[p(e.prefix),`theme-vir-style`].join(`-`)}function U(e,n,r){let i=N(t(e.colors).flatMap(e=>[W({layerKey:`background`,themeColor:e,themeOverride:n}),W({layerKey:`foreground`,themeColor:e,themeOverride:n})]));return f(i,H(e),r)}function W({layerKey:e,themeOverride:t,themeColor:n}){let r=String(n[e].name);return[r,t?.overrides[r]||n[e].default]}var G;(function(e){e.Light=`light`,e.Dark=`dark`,e.Auto=`auto`})(G||={});var K=class extends O()(`vira-theme-applied`){},q=({useDarkTheme:e})=>{U(w,e?x:void 0),globalThis.document.documentElement.style.colorScheme=e?`dark`:`light`;let t=`meta[name="theme-color"]`;if(!globalThis.document.querySelector(t)){let e=globalThis.document.createElement(`meta`);e.setAttribute(`name`,`theme-color`),globalThis.document.head.append(e)}globalThis.document.querySelectorAll(t).forEach(t=>{t.removeAttribute(`media`),t.setAttribute(`content`,e?y:D)})},J=`(prefers-color-scheme: dark)`,Y={selectedTheme:L({theme:l(G)})},X=class extends F{applyThemeCallback=q;localStorageClient;storage;selectedTheme;appliedTheme;removeThemePreferenceListener=I(globalThis.matchMedia(J),`change`,e=>{r.instanceOf(e,MediaQueryListEvent),this.selectedTheme===G.Auto&&this.applySelection(G.Auto)});constructor(e={}){if(super(),e.applyTheme&&(this.applyThemeCallback=e.applyTheme),e.storage)this.storage=e.storage;else{let t=new V(Y,{storeName:e.storeName||`vira-theme`});this.localStorageClient=t,this.storage={init:t.get.selectedTheme()?.theme,save(e){t.set.selectedTheme({theme:e})}}}this.selectedTheme=this.storage.init||G.Auto,this.applySelection(this.selectedTheme)}getCurrentTheme(){return this.selectedTheme}getAppliedTheme(){return this.appliedTheme||G.Light}setSelectedTheme(e){this.selectedTheme=e,this.applySelection(e),this.storage.save(e)}destroy(){this.removeThemePreferenceListener(),this.localStorageClient?.destroy(),super.destroy()}applySelection(e){let t=e===G.Dark||e===G.Auto&&globalThis.matchMedia(J).matches,n=t?G.Dark:G.Light;this.applyThemeCallback({useDarkTheme:t}),n!==this.appliedTheme&&(this.appliedTheme=n,this.dispatch(new K({detail:n})))}},Z=1e3;function re({hostElement:e,loadingScreenElement:t,options:n,screenSize:r}){let i=e.style.zoom?void 0:_({screenSize:r,virtualHeight:n.virtualHeight,virtualWidth:n.virtualWidth})?.scale;i==null?t.style.removeProperty(`zoom`):t.style.zoom=String(i)}var Q=P()({tagName:`antha-asset-loading-screen`,state(){return{resizeObserver:void 0}},cssVars:{"antha-asset-loading-screen-fade-ms":E({value:Z,suffix:`ms`})},hostClasses:{"antha-asset-loading-screen-completed"({inputs:e}){return e.completed}},init({host:e,inputs:t,updateState:n}){let{resizeObserver:r}=M(t.hostElement,({contentRect:n})=>{re({hostElement:t.hostElement,loadingScreenElement:e,options:t.options,screenSize:n})});n({resizeObserver:r})},cleanup({state:e}){e.resizeObserver?.disconnect()},styles({cssVars:t,hostClasses:n}){return e`
            :host {
                position: fixed;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                background-color: black;
                color: white;
                z-index: 9999;
                gap: 24px;
                opacity: 1;
                transition: opacity ${t[`antha-asset-loading-screen-fade-ms`].value} ease-in;
            }

            .loading-text {
                font-size: 24px;
                position: relative;
            }

            .dots {
                font-family: monospace;
                position: absolute;
                left: 100%;
                bottom: 0;
            }

            .progress-track {
                width: 300px;
                height: 1em;
                overflow: hidden;
                border: 4px solid white;
            }

            .current-resource-name {
                font-size: 14px;
                opacity: 0.7;
            }

            .progress-fill {
                height: 100%;
                background-color: white;
                transition: width ${200}ms ease-in;
            }

            ${n[`antha-asset-loading-screen-completed`].selector} {
                opacity: 0;
            }
        `},render({host:t,inputs:n,cssVars:r}){i({forCssVar:r[`antha-asset-loading-screen-fade-ms`],onElement:t,toValue:E({value:n.loadingScreenFadeMs,suffix:`ms`})});let a=n.dotCount%4,o=`.`.repeat(a)+`\xA0`.repeat(3-a);return m`
            <span class="loading-text">
                Loading
                <span class="dots">${o}</span>
            </span>
            <div>
                <span class="current-resource-name">
                    ${n.currentResourceName||m`
                        &nbsp;
                    `}
                </span>
                <div class="progress-track">
                    <div
                        class="progress-fill"
                        style=${e`
                            width: ${n.progressPercent}%;
                        `}
                    ></div>
                </div>
            </div>
        `}}),ie=`antha-asset`;function ae(e={}){let t=e.loadingScreenFadeMs??1e3;return C({modName:ie,async cleanup({state:e}){await e.assetLoader?.destroy()},execute({hostElement:n,state:r,engine:i}){if(r.assetLoader||=new k({logger:i.log}),r.assetLoader.advanceLoadState({currentTick:i.currentTick,engineTime:i.engineTime}),e.hideLoadingScreen)return;let a=r.assetLoader.loadState;if(a&&(a.completedAt==null||i.engineTime<=a.completedAt+t)){let r=a.total>0?a.current/a.total*100:0;return m`
                    <${Q.assign({hostElement:n,options:e,progressPercent:r,dotCount:Math.floor(i.engineTime/500)%4,completed:a.completedAt!=null,currentResourceName:a.currentResourceName,loadingScreenFadeMs:t})}></${Q}>
                `}}})}function oe(){return function(e){return C({modName:`antha-bootstrap`,execute({engine:t,state:n}){let r=n.assetLoader;if(!r||n.hasStartedBootstrap)return A;n.hasStartedBootstrap=!0;let i=r.createLoadSession();return i.reportProgress({current:0,currentResourceName:e.assetName||`Game code`,total:0}),Promise.resolve().then(()=>e.loadModule()).then(async a=>{let o=await e.bootstrap({assetLoader:r,engine:t,loadSession:i,module:a,state:n});t.currentMods.push(...o.mods),i.complete()}).catch(e=>{i.complete(),t.log.error(u(e,`Failed to bootstrap game.`))}),A}})}}var $=P()({tagName:`vir-game`,events:{loadingScreenRendered:d()},styles:e`
        :host {
            background: black;
            display: block;
            height: 100%;
            overflow: hidden;
            position: relative;
            width: 100%;
        }

        ${j} {
            display: block;
            height: 100%;
            padding: 0;
            position: relative;
            width: 100%;
        }
    `,state(){return{engine:new ee({mods:[ae({loadingScreenFadeMs:500,virtualHeight:T.height,virtualWidth:T.width}),oe()({assetName:`Game code`,async loadModule(){return await te(()=>import(`./load-game-BWJBFU3Q.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8]))},bootstrap({assetLoader:e,engine:t,loadSession:n,module:r,state:i}){return r.bootstrapGame({assetLoader:e,engine:t,loadSession:n,state:i})}})]}),cleanup:void 0}},init({dispatch:e,events:t,state:n,updateState:r}){let i=n.engine.observable.listen(!1,()=>{i(),e(new t.loadingScreenRendered({detail:void 0}))});r({cleanup:i})},cleanup({state:e}){e.cleanup?.()},render({state:e}){return m`
            <${j.assign({engine:e.engine})}></${j}>
        `}});P()({tagName:`vir-app`,styles:e`
        :host {
            color: ${w.colors[`theme-default`].foreground.value};
            display: block;
            font-family: sans-serif;
            height: 100%;
            width: 100%;
            ${ne}
        }
    `,state(){let e=new X;return e.setSelectedTheme(G.Dark),{hasRenderedGameLoadingScreen:!1,themeClient:e}},cleanup({state:e}){e.themeClient.destroy()},render({state:e,updateState:t}){return m`
            <${$}
                ${R($.events.loadingScreenRendered,()=>{t({hasRenderedGameLoadingScreen:!0})})}
            ></${$}>
            ${e.hasRenderedGameLoadingScreen?S:m`
                      <slot></slot>
                  `}
        `}});