'use strict';
// Logic-only checks, not browser tests. Each case starts with fresh synthetic data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const cases=[
  [
    "Role comparison includes special sections and extra rights",
    "P1",
    "const html=tCompareRows(tRole('admin'),tRole('support'));check(html.includes('Проверка пополнений')&&html.includes('Проверка личности'),'Comparison omits special sections or extra permissions');"
  ],
  [
    "Role union includes both roles",
    "P1",
    "const s=tPerson('s7'),d=tCardState(s);check(!tChangeStaffRole(d,'admin',true),'Cannot assign role');check(!tCardCommit(s),'Cannot commit');check(tEffectiveRole(s).specialSections.includes('Агенты')&&tHasRole(s,'r1'),'Role union lost rights');"
  ],
  [
    "Last role cannot be removed",
    "P1",
    "const d=tCardState(tPerson('s7'));check(!!tChangeStaffRole(d,'r1',false),'Last role removable');"
  ],
  [
    "Own roles cannot be edited",
    "P1",
    "check(!tCanManageRoles(tPerson('s1')),'Owner can edit own roles');"
  ],
  [
    "Disabled employee cannot change roles",
    "P1",
    "check(!tCanManageRoles(tPerson('s9')),'Disabled user editable');"
  ],
  [
    "Owner assignment requires a key",
    "P1",
    "const d=tCardState(tPerson('s5'));check(!!tSupportRoleChange(d,'owner'),'Owner assignment without key accepted');"
  ],
  [
    "Empty name rejected",
    "P1",
    "const s=tPerson('s2');tCardState(s).name=' ';check(!!tCardCommit(s),'Empty name accepted');"
  ],
  [
    "Duplicate email rejected",
    "P1",
    "const s=tPerson('s2');tCardState(s).email=tPerson('s3').email;check(!!tCardCommit(s),'Duplicate email accepted');"
  ],
  [
    "Invalid IP rejected",
    "P1",
    "const s=tPerson('s2'),d=tCardState(s);d.restricted=true;d.ipsText='192.0.2.256';check(!!tCardCommit(s),'Invalid IP accepted');"
  ],
  [
    "Duplicate IPs normalized",
    "P2",
    "const s=tPerson('s2'),d=tCardState(s);d.restricted=true;d.ipsText='192.0.2.10, 192.0.2.10';check(!tCardCommit(s)&&s.ips.length===1,'Duplicate IPs not normalized');"
  ],
  [
    "New employee name validation consistent",
    "P2",
    "TM.edit='new';TM.draft={name:'A'.repeat(61),email:'ux-test@example.invalid',job:'',role:'support',way:'Почта',ips:[],restricted:false};tSave();check(!D.team.some(s=>s.email==='ux-test@example.invalid'),'Create allows name beyond edit limit');"
  ],
  [
    "Search normalizes spaces and case",
    "P2",
    "TM.staffQuery='  MANAGER@EXAMPLE.INVALID  ';check(D.team.filter(s=>tStaffMatches(s)).map(s=>s.id).join()==='s2','Search mismatch');"
  ],
  [
    "Role filter OR, across categories AND",
    "P2",
    "TM.filters.role=['manager','admin'];TM.filters.way=['Ключ'];check(D.team.filter(s=>tStaffMatches(s)).map(s=>s.id).sort().join()==='s2,s3','Filter combination mismatch');TM.filters.way=['Почта'];check(!D.team.some(s=>tStaffMatches(s)),'Cross-category filters not AND');"
  ],
  [
    "Journal actor and target scopes separate",
    "P1",
    "const f=tBlankLogFilters();f.employee=['s4'];const a=TLOG.filter(x=>tLogMatches(x,f,'actor',false,'')),b=TLOG.filter(x=>tLogMatches(x,f,'target',false,''));check(a.length&&b.length&&a.every(x=>x.actorId==='s4')&&b.every(x=>tLogTargets(x).includes('s4')),'Actor/target scope incorrect');"
  ],
  [
    "Role seed event associated with affected staff",
    "P2",
    "const f=tBlankLogFilters();f.employee=['s7'];check(TLOG.some(x=>x.target==='Дизайнер'&&tLogMatches(x,f,'target',false,'')),'Missing affected employee event');"
  ],
  [
    "Staff changes retain stable target ID after email change",
    "P1",
    "const s=tPerson('s2'),d=tCardState(s);d.email='renamed@example.invalid';check(!tCardCommit(s),'Cannot update email');const f=tBlankLogFilters();f.employee=[s.id];check(TLOG.some(x=>x.staffId===s.id&&tLogMatches(x,f,'target',false,'')),'Journal lost link after email change');"
  ],
  [
    "Role dates sort by time, not only day",
    "P3",
    "TLOG.unshift({target:'Маркетолог',action:'Изменение роли',time:'08.12.2026, 18:30'});check(tRoleDate(tRole('r2'))>tRoleDate(tRole('r1')),'Same-day role dates compare equal');"
  ],
  [
    "Duplicate role name rejected",
    "P2",
    "check(!tRoleValid({rname:' дизайнер ',levels:['Просмотр']},'new'),'Duplicate role name accepted');"
  ]
];
const stub="const window={confirm:()=>true};";
const harness="\nconst D=window.demoData;\nconst document={addEventListener:()=>{},querySelector:()=>null};\nconst S={view:'team'};\nconst modal={open:false,querySelector:()=>null};\nconst $=()=>({textContent:'',scrollIntoView(){}});\nconst render=()=>{},notify=()=>{},show=()=>{};\nconst esc=x=>String(x??'');\nconst uiAvatarPhoto=()=>true;\nfunction check(condition,message){if(!condition)throw new Error(message);}\n";
function runAudit(team,fixture){
 return cases.map(([name,priority,body])=>{
  try{
   new Function(stub+'\n'+fixture+'\n'+harness+'\n'+team+'\n'+body)();
   return {name,priority,status:'PASS'};
  }catch(e){return {name,priority,status:e.name==='Error'?'FAIL':'BLOCKED',error:String(e.message)};}
 });
}
const root=path.resolve(__dirname,'..');
const {execFileSync}=require('node:child_process');
const args=process.argv.slice(2);
if(args.some(a=>a!=='--offline')){
 console.error('Usage: node tests/logic_audit.cjs [--offline]');
 process.exit(2);
}
const offline=args.includes('--offline');
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
let source,rows;
try{
 const remote=git('remote','get-url','origin').trim();
 if(!/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)rrpdsgn111126\/admin-ui-demo(?:\.git)?\/?$/i.test(remote))throw Error('Unexpected origin');
 const ref='refs/remotes/origin/main';
 if(!offline)git('fetch','--no-tags','origin','refs/heads/main:'+ref);
 const revision=git('rev-parse','--verify',ref+'^{commit}').trim();
 if(!/^[0-9a-f]{40,64}$/.test(revision))throw Error('Cannot identify target commit');
 source={branch:'origin/main',commit:revision,source_mode:offline?'cached-main':'fresh-main',commit_date:git('show','-s','--format=%cI',revision).trim()};
 console.log('Prototype:',source.branch,'@',revision,source.source_mode);
 rows=runAudit(git('show',revision+':js/team.js'),git('show',revision+':mocks/data.js'));
}catch(e){
 console.error('Prototype update blocked:',String(e.message));
 process.exit(2);
}
const out=path.join(os.homedir(),'admin-ui-ux-reports','logic-'+new Date().toISOString().replace(/[:.]/g,'-'));
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'logic.json'),JSON.stringify({source,cases:rows},null,2));
for(const r of rows)console.log(r.status,r.priority,r.name,r.error||'');
console.log('Report:',out);
process.exitCode=rows.some(r=>r.status!=='PASS')?1:0;
