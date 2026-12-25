// Example game shown by the Sample button: a menu, two levels and shared UI. Pure.
// links: 'from/component>to/component>reason', separated by commas.
import { newBox, normalize, uid, VERSION } from './plan.js';

export function samplePlan() {
  const b=(id,k,layer,scenes,what,o={})=>newBox({id,name:id,k,layer,scenes,what,...o});
  const c=(id,k,...so)=>({id,name:id.split('_').pop(),k,so});
  const L=['l1','l2'];
  const l=(t,s)=>s.split(',').map(x=>{const[f,to,why]=x.trim().split('>'),[from,fc]=f.split('/'),[tt,tc]=to.split('/');return{id:uid(),t,from,fc:fc||'',to:tt,tc:tc||'',why:why||''}});
  return normalize({version:VERSION,name:'Sample game',rows:[{id:'r1',layer:'logic',sc:L,ui:false,name:'General'},{id:'r2',layer:'logic',sc:L,ui:false,name:'Player'}],scenes:[{id:'menu',name:'Main menu'},{id:'l1',name:'Level 1'},{id:'l2',name:'Level 2'}],
  data:[{id:'AudioLibrary',what:'Clips and volumes'},{id:'PlayerConfig',what:'Speed, jump and base health'},{id:'WeaponSet',what:'Damage and cooldowns'},{id:'SlimeStats',what:'Enemy health and speed'},{id:'ForestWaves',what:'Enemies in each wave'},{id:'BossConfig',what:'Phases and attacks'},{id:'RunModifiers',what:'Bonuses picked up in a run',mut:true}].map(d=>({name:d.id,mut:false,...d})),
  boxes:[
  b('GameBootstrap','mono','app',[],'Starts the services, then opens the menu',{entry:true,status:'done'}),
  b('SceneFlow','plain','app',[],'Loads and unloads scenes',{iface:'ISceneFlow',status:'done'}),
  b('SaveService','plain','app',[],'Reads and writes the save file',{iface:'ISaveService',impls:'LocalSave, CloudSave',status:'doing'}),
  b('PlayerProgress','plain','app',[],'Keeps coins and unlocked levels',{state:[{n:'Coins',s:true},{n:'Unlocked levels',s:true}],status:'doing'}),
  b('AudioService','mono','app',[],'Plays music and effects',{iface:'IAudioService',so:['AudioLibrary'],status:'done'}),
  b('Analytics','plain','app',[],'Reports milestones',{iface:'IAnalytics'}),
  b('PauseMenu','mono','logic',L,'Stops time and shows options',{ui:true,status:'done'}),
  b('Hud','mono','logic',L,'Shows health and coins',{ui:true,status:'doing'}),
  b('PlayerHealth','plain','logic',L,'Applies damage and healing',{row:'r2',iface:'IDamageable',so:['PlayerConfig'],state:[{n:'Health',s:false}],status:'done'}),
  b('CombatService','plain','logic',L,'Works out every hit',{row:'r2',iface:'ICombat',so:['RunModifiers'],status:'doing'}),
  b('TutorialGuide','plain','logic',['menu','l1'],'Decides which tip comes next',{state:[{n:'Tips seen',s:true}]}),
  b('MenuController','plain','logic',['menu'],'Runs the menu options',{entry:true,status:'done'}),
  b('ForestInstaller','plain','logic',['l1'],'Builds the level',{entry:true,status:'done'}),
  b('WaveDirector','plain','logic',['l1'],'Decides when enemies appear',{so:['ForestWaves'],state:[{n:'Current wave',s:false}],status:'doing'}),
  b('CastleInstaller','plain','logic',['l2'],'Builds the level',{entry:true}),
  b('BossBrain','plain','logic',['l2'],'Picks the next attack',{so:['BossConfig'],state:[{n:'Phase',s:false}]}),
  b('Player','obj','scene',L,'',{comps:[c('PlayerController','mono','PlayerConfig'),c('WeaponHolder','mono','WeaponSet'),c('p_Rigidbody2D','unity'),c('p_Animator','unity')],status:'doing'}),
  b('CameraRig','mono','scene',L,'Follows the player',{status:'done'}),
  b('Backdrop','obj','scene',['menu'],'',{comps:[c('ParallaxScroller','mono'),c('b_Camera','unity')],status:'done'}),
  b('EnemySpawner','mono','scene',['l1'],'Places enemies on the map',{status:'done'}),
  b('Slime','obj','scene',['l1'],'',{runtime:true,comps:[c('EnemyAI','mono','SlimeStats'),c('HitReceiver','mono'),c('s_Rigidbody2D','unity')],status:'doing'}),
  b('Boss','obj','scene',['l2'],'',{comps:[c('BossController','mono'),c('b_HitReceiver','mono'),c('b_Animator','unity')]}),
  b('ArenaDoor','mono','scene',['l2'],'Opens when the boss falls'),
  b('MenuView','mono','scene',['menu'],'Buttons and title',{ui:true,status:'done'}),
  b('TipPopup','mono','scene',['l1'],'Shows one tip',{ui:true}),
  b('BossHealthBar','mono','scene',['l2'],'Shows boss health',{ui:true})],
  links:[...l('uses','PlayerProgress>SaveService>stores progress,MenuController>SceneFlow>opens a level,PauseMenu>SceneFlow>returns to the menu,PauseMenu>AudioService>lowers the music,Hud>PlayerHealth>reads health,Hud>PlayerProgress>reads coins,CombatService>PlayerHealth>applies damage,TutorialGuide>SaveService>remembers tips,WaveDirector>EnemySpawner>asks for a wave,Slime/HitReceiver>CombatService>reports hits,Player/WeaponHolder>CombatService>reports attacks,Boss/BossController>BossBrain>asks what to do,Boss/b_HitReceiver>CombatService>reports hits,CameraRig>Player>follows,MenuView>MenuController>sends clicks,TipPopup>TutorialGuide>asks for the tip,BossHealthBar>BossBrain>reads the phase'),
  ...l('creates','GameBootstrap>SaveService,GameBootstrap>PlayerProgress,GameBootstrap>AudioService,GameBootstrap>Analytics,GameBootstrap>SceneFlow,MenuController>TutorialGuide,MenuController>MenuView,ForestInstaller>PlayerHealth,ForestInstaller>CombatService,ForestInstaller>WaveDirector,ForestInstaller>Hud,ForestInstaller>PauseMenu,CastleInstaller>BossBrain,CastleInstaller>PlayerHealth,CastleInstaller>CombatService,CastleInstaller>Hud,CastleInstaller>PauseMenu,EnemySpawner>Slime>one per wave slot'),
  ...l('event','PlayerHealth>Hud>health changed,PlayerHealth>AudioService>player hurt,CombatService>PlayerProgress>coins earned,WaveDirector>TutorialGuide>first wave,WaveDirector>Analytics>wave finished,BossBrain>ArenaDoor>boss defeated,BossBrain>BossHealthBar>phase changed,SceneFlow>Analytics>scene opened,PlayerHealth>PauseMenu>player died')]}).plan;
}
