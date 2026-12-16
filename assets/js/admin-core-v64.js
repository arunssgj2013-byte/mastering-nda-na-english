(function(){
  const SUPABASE_URL='https://qwpmbrysjxqislxnwwlk.supabase.co';
  const PUBLISHABLE_KEY='sb_publishable_8I7FJTA-VPknW5Ex9voH9Q_EkrDphC_';
  const ADMIN_API=SUPABASE_URL+'/functions/v1/admin-portal';
  const APPROVED_ADMIN='masteringndaenglish@gmail.com';
  const sb=window.supabase.createClient(SUPABASE_URL,PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
  const fmtDate=v=>v?new Date(v).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'—';
  const fmtNum=v=>Number(v||0).toLocaleString('en-IN');
  const fmtDuration=s=>{const n=Math.max(0,Number(s||0)),m=Math.floor(n/60),sec=Math.round(n%60);return m?`${m}m ${sec}s`:`${sec}s`};
  const pct=v=>Number(v||0).toFixed(1)+'%';
  const mark=(msg,type='')=>{const el=$('#adminStatus');if(!el)return;el.textContent=msg||'';el.className='admin-status '+type};
  const setScreen=id=>$$('[data-admin-screen]').forEach(x=>x.classList.toggle('hidden',x.dataset.adminScreen!==id));
  let dashboardData=null;

  async function api(action,payload={}){
    const {data:{session}}=await sb.auth.getSession();
    if(!session?.access_token)throw Object.assign(new Error('Please sign in as administrator.'),{code:'NO_AUTH'});
    const r=await fetch(ADMIN_API,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action,...payload})});
    let data={};try{data=await r.json()}catch{}
    if(!r.ok){const e=new Error(data.error||'Unable to complete request.');e.status=r.status;e.code=data.code;throw e}
    return data;
  }

  async function signOut(){await sb.auth.signOut();dashboardData=null;closeBatchPicker();renderBatch();setScreen('login');$('#adminLoginForm')?.reset();mark('Signed out.','ok')}

  async function signIn(e){
    e.preventDefault();const f=new FormData(e.currentTarget),email=String(f.get('email')||'').trim().toLowerCase(),password=String(f.get('password')||''),btn=e.submitter;
    mark('Signing in securely…');btn.disabled=true;
    try{
      const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;
      await enterAdmin();
    }catch(err){mark(err.message||'Unable to sign in.','error')}finally{btn.disabled=false}
  }

  async function activateAdmin(e){
    e.preventDefault();const f=new FormData(e.currentTarget),email=String(f.get('email')||'').trim().toLowerCase(),password=String(f.get('password')||''),confirm=String(f.get('confirm')||''),btn=e.submitter;
    mark('Creating secure administrator access…');btn.disabled=true;
    try{
      if(email!==APPROVED_ADMIN)throw new Error('This email is not approved for administrator access.');
      if(password.length<10)throw new Error('Use a password of at least 10 characters.');
      if(password!==confirm)throw new Error('The two passwords do not match.');
      const redirectTo=location.origin+location.pathname+'?confirmed=1';
      const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:redirectTo,data:{role:'admin',display_name:'Arun Kumar'}}});
      if(error)throw error;
      if(data.session){mark('Administrator account is active. Loading dashboard…','ok');await enterAdmin();return}
      mark('Verification email sent. Open the email, confirm your address, then return here and sign in.','ok');
      setScreen('login');$('#adminLoginEmail').value=email;
    }catch(err){const m=String(err.message||'');mark(/already registered|already been registered/i.test(m)?'This admin email already has an account. Use Login or Forgot Password.':m,'error')}finally{btn.disabled=false}
  }

  async function forgotPassword(){
    const email=String($('#adminLoginEmail')?.value||APPROVED_ADMIN).trim().toLowerCase();
    if(email!==APPROVED_ADMIN){mark('Enter the approved administrator email first.','error');return}
    mark('Sending password-reset email…');
    const redirectTo=location.origin+location.pathname+'?recovery=1';
    const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo});
    if(error)mark(error.message,'error');else mark('Password-reset email sent. Check your inbox and follow the secure link.','ok');
  }

  async function updatePassword(e){
    e.preventDefault();const f=new FormData(e.currentTarget),p=String(f.get('password')||''),c=String(f.get('confirm')||''),btn=e.submitter;
    if(p.length<10){mark('Use a password of at least 10 characters.','error');return}if(p!==c){mark('The two passwords do not match.','error');return}
    btn.disabled=true;mark('Updating password…');
    const {error}=await sb.auth.updateUser({password:p});
    btn.disabled=false;if(error){mark(error.message,'error');return}
    history.replaceState({},'',location.pathname);mark('Password updated successfully.','ok');await enterAdmin();
  }

  async function enterAdmin(){
    mark('Verifying administrator access…');
    const {data:{user}}=await sb.auth.getUser();
    if(!user){setScreen('login');return}
    if((user.email||'').toLowerCase()!==APPROVED_ADMIN){await sb.auth.signOut();setScreen('login');mark('This account is not authorised for the administrator dashboard.','error');return}
    try{
      const {data:aal}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if(aal?.currentLevel==='aal1'&&aal?.nextLevel==='aal2'){
        await showMfaChallenge();return;
      }
      await loadDashboard();
    }catch(err){
      if(err.code==='MFA_REQUIRED'){await showMfaChallenge();return}
      if(err.code==='EMAIL_NOT_VERIFIED'){setScreen('login');mark('Please verify the administrator email before signing in.','error');return}
      if(err.code==='NOT_ADMIN'){await sb.auth.signOut();setScreen('login');mark(err.message,'error');return}
      mark(err.message||'Unable to verify administrator access.','error');
    }
  }

  async function showMfaChallenge(){
    const {data,error}=await sb.auth.mfa.listFactors();if(error)throw error;
    const factors=[...(data?.totp||[])].filter(f=>f.status==='verified');
    if(!factors.length){await loadDashboard();return}
    window.__mneMfaFactor=factors[0].id;
    setScreen('mfa');mark('Enter the 6-digit code from your authenticator app.');$('#mfaCode')?.focus();
  }

  async function verifyMfa(e){
    e.preventDefault();const code=String(new FormData(e.currentTarget).get('code')||'').replace(/\D/g,''),btn=e.submitter;if(code.length!==6){mark('Enter the 6-digit authenticator code.','error');return}
    btn.disabled=true;mark('Verifying second factor…');
    const {error}=await sb.auth.mfa.challengeAndVerify({factorId:window.__mneMfaFactor,code});btn.disabled=false;
    if(error){mark(error.message,'error');return}mark('Two-factor verification complete.','ok');await loadDashboard();
  }

  async function beginMfaEnrollment(){
    mark('Preparing two-step verification…');
    const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Mastering NDA Admin'});
    if(error){mark(error.message,'error');return}
    window.__mneEnrollFactor=data.id;
    $('#mfaSetupQr').src=data.totp.qr_code;
    $('#mfaSetupSecret').textContent=data.totp.secret;
    $('#mfaSetupBox').classList.remove('hidden');
    $('#mfaSetupCode').focus();
    mark('Scan the QR code with Google Authenticator, Microsoft Authenticator, Authy or a similar app.');
  }

  async function confirmMfaEnrollment(e){
    e.preventDefault();const code=String(new FormData(e.currentTarget).get('code')||'').replace(/\D/g,''),btn=e.submitter;if(code.length!==6){mark('Enter the 6-digit code from the authenticator app.','error');return}
    btn.disabled=true;mark('Confirming two-step verification…');
    const {error}=await sb.auth.mfa.challengeAndVerify({factorId:window.__mneEnrollFactor,code});
    if(error){btn.disabled=false;mark(error.message,'error');return}
    try{await api('set_mfa_requirement');mark('Two-step verification is now required for this administrator account.','ok');$('#mfaSetupBox').classList.add('hidden');await loadDashboard()}catch(err){mark(err.message,'error')}finally{btn.disabled=false}
  }

  function statusLabel(growth){const n=Number(growth||0);return n>2?['Improving','good']:n<-2?['Needs Attention','bad']:['Stable','neutral']}
  function renderSummary(s){
    const cards=[['Total Visitors',s.total_visitors||0],['Total Visits',s.total_visits||0],['Registered Users',s.registeredUsers??s.registeredStudents??0],['Active Users (30d)',s.activeUsers30d??s.activeStudents30d??0],['Quiz Attempts',s.totalQuizAttempts||0],['Average Accuracy',pct(s.averageAccuracy||0)]];
    $('#adminStats').innerHTML=cards.map(([k,v])=>`<div class="admin-stat"><strong>${typeof v==='number'?fmtNum(v):v}</strong><span>${esc(k)}</span></div>`).join('');
  }

  function fillFilters(students){
    const cls=[...new Set(students.filter(x=>(x.user_type||'STUDENT')==='STUDENT').map(x=>x.class_name).filter(Boolean))].sort();const states=[...new Set(students.map(x=>x.state_ut).filter(Boolean))].sort();
    $('#adminClassFilter').innerHTML='<option value="">All Classes</option>'+cls.map(x=>`<option>${esc(x)}</option>`).join('');
    $('#adminStateFilter').innerHTML='<option value="">All States/UTs</option>'+states.map(x=>`<option>${esc(x)}</option>`).join('');
  }

  function renderStudents(){
    const all=dashboardData?.students||[],q=String($('#adminSearch')?.value||'').trim().toLowerCase(),role=$('#adminRoleFilter')?.value||'',cl=$('#adminClassFilter')?.value||'',st=$('#adminStateFilter')?.value||'',sort=$('#adminSortUsers')?.value||'recent';
    let rows=all.filter(x=>{const type=x.user_type||'STUDENT',hay=[x.full_name,x.email,x.school,x.state_ut,x.pincode,type].join(' ').toLowerCase();return(!q||hay.includes(q))&&(!role||type===role)&&(!cl||x.class_name===cl)&&(!st||x.state_ut===st)});
    const stamp=x=>new Date(x||0).getTime()||0;
    rows=rows.slice().sort((a,b)=>{
      if(sort==='attempts')return Number(b.total_attempts||0)-Number(a.total_attempts||0);
      if(sort==='accuracy')return Number(b.average_accuracy||0)-Number(a.average_accuracy||0);
      if(sort==='registered')return stamp(b.registered_at)-stamp(a.registered_at);
      if(sort==='name')return String(a.full_name||'').localeCompare(String(b.full_name||''));
      return stamp(b.last_activity_at||b.latest_attempt_at||b.last_login_at)-stamp(a.last_activity_at||a.latest_attempt_at||a.last_login_at);
    });
    $('#adminStudentCountLabel').textContent=`Showing ${rows.length} of ${all.length} users`;
    $('#adminStudentsBody').innerHTML=rows.length?rows.map(x=>{const [label,tone]=statusLabel(x.growth_points),type=x.user_type||'STUDENT',roleLabel=type==='TEACHER'?'Teacher':type==='OTHER'?'Other User':'Student';return `<tr><td><b>${esc(x.full_name)}</b><small>${esc(x.email)}</small></td><td>${esc(roleLabel)}</td><td>${type==='STUDENT'?esc(x.class_name||'—'):'—'}</td><td>${esc(x.state_ut||'—')}</td><td>${esc(x.pincode||'—')}</td><td>${esc(x.school||'—')}</td><td><b>${fmtNum(x.total_attempts)}</b></td><td>${Number(x.best_score||0).toFixed(2)}</td><td>${pct(x.average_accuracy)}</td><td><span class="perf-pill ${tone}">${esc(label)} ${Number(x.growth_points||0)>0?'+':''}${Number(x.growth_points||0).toFixed(1)} pts</span></td><td>${fmtDate(x.last_activity_at||x.latest_attempt_at||x.last_login_at)}</td><td><button class="table-action" data-student-id="${esc(x.student_id)}">Open Record</button></td></tr>`}).join(''):'<tr><td colspan="12" class="empty-cell">No users match these filters.</td></tr>';
    $$('[data-student-id]',$('#adminStudentsBody')).forEach(b=>b.addEventListener('click',()=>openStudent(b.dataset.studentId)));
  }


  const batchKey='mne-admin-ssgj-xi-roster-v1';
  let batchDraft=null;
  function savedBatch(){try{const a=JSON.parse(localStorage.getItem(batchKey)||'[]');return new Set(Array.isArray(a)?a.map(String):[])}catch{return new Set()}}
  function batchStudents(){const ids=savedBatch();return (dashboardData?.students||[]).filter(x=>ids.has(String(x.student_id)))}
  function renderBatchPicker(){
    if(!batchDraft)return;
    const q=$('#batchSearch').value.trim().toLowerCase();
    const rows=(dashboardData?.students||[]).filter(x=>[x.full_name,x.email,x.class_name,x.school].join(' ').toLowerCase().includes(q)).sort((a,b)=>String(a.full_name||'').localeCompare(String(b.full_name||'')));
    $('#batchPickerList').innerHTML=rows.map(x=>'<label style="display:flex;gap:10px;padding:8px;border-bottom:1px solid #ddd"><input type="checkbox" data-roster-id="'+esc(x.student_id)+'" '+(batchDraft.has(String(x.student_id))?'checked':'')+'><span><b>'+esc(x.full_name)+'</b><br><small>'+esc(x.email)+' · '+esc(x.class_name)+' · '+esc(x.school)+'</small></span></label>').join('')||'No matching accounts.';
    $('#batchSelectedCount').textContent=batchDraft.size+' selected';
  }
  function closeBatchPicker(){batchDraft=null;$('#batchPicker').hidden=true;$('#batchPickerList').textContent=''}
  function bindBatchPicker(){
    $('#batchManage').addEventListener('click',()=>{if(!dashboardData)return;batchDraft=savedBatch();$('#batchPicker').hidden=false;$('#batchSearch').value='';renderBatchPicker()});
    $('#batchCancel').addEventListener('click',closeBatchPicker);
    $('#batchSearch').addEventListener('input',renderBatchPicker);
    $('#batchPickerList').addEventListener('change',e=>{const id=e.target.dataset.rosterId;if(!batchDraft||!id)return;if(e.target.checked)batchDraft.add(id);else batchDraft.delete(id);$('#batchSelectedCount').textContent=batchDraft.size+' selected'});
    $('#batchSave').addEventListener('click',()=>{if(!dashboardData||!batchDraft)return;try{localStorage.setItem(batchKey,JSON.stringify([...batchDraft]))}catch{mark('Unable to save batch on this browser.','error');return}closeBatchPicker();renderBatch();mark('Batch saved on this browser.','ok')});
  }
  function renderBatch(){
    const body=$('#batchStudentsBody');if(!body)return;
    const rows=batchStudents().sort((a,b)=>String(a.full_name||'').localeCompare(String(b.full_name||'')));
    const active=rows.filter(x=>Number(x.total_attempts)>0), measured=active.filter(x=>x.average_accuracy!=null&&Number.isFinite(Number(x.average_accuracy)));
    const avg=measured.length?pct(measured.reduce((n,x)=>n+Number(x.average_accuracy),0)/measured.length):'—';
    $('#batchSummary').innerHTML=[['Registered batch members',rows.length],['Students with attempts',active.length],['No recorded attempts',rows.length-active.length],['Total attempts',rows.reduce((n,x)=>n+Number(x.total_attempts||0),0)],['Mean student accuracy',avg]].map(([k,v])=>'<div class="admin-stat"><strong>'+esc(v)+'</strong><span>'+esc(k)+'</span></div>').join('');
    body.innerHTML=rows.map(x=>'<tr><td><b>'+esc(x.full_name)+'</b></td><td>'+esc(x.class_name)+'</td><td>'+fmtNum(x.total_attempts)+'</td><td>'+fmtNum(x.unique_papers_attempted)+'</td><td>'+(Number(x.total_attempts)>0&&x.average_accuracy!=null?pct(x.average_accuracy):'—')+'</td><td>'+(Number(x.total_attempts)>0&&x.growth_points!=null?Number(x.growth_points).toFixed(1):'—')+'</td><td>'+fmtDate(x.last_activity_at||x.latest_attempt_at||x.last_login_at)+'</td><td><button type="button" class="table-action" data-batch-id="'+esc(x.student_id)+'">Open Record</button></td></tr>').join('')||'<tr><td colspan="8">No students selected. Choose Manage Students.</td></tr>';
    $$('[data-batch-id]',body).forEach(b=>b.addEventListener('click',()=>openStudent(b.dataset.batchId)));
    $('#batchExport').disabled=!rows.length;
  }
  function exportBatch(){
    const rows=batchStudents();if(!rows.length)return;
    const cell=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const data=[['Name','Class','Attempts','Unique papers','Average accuracy (%)','Growth points','Last activity'],...rows.map(x=>[x.full_name,x.class_name,x.total_attempts||0,x.unique_papers_attempted||0,Number(x.total_attempts)>0?x.average_accuracy:'',Number(x.total_attempts)>0?x.growth_points:'',x.last_activity_at||x.latest_attempt_at||x.last_login_at])];
    const url=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='SSGJ-Class-XI-performance.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function renderRecent(){
    const logs=dashboardData?.recentLogins||[],acts=dashboardData?.recentActivity||[],atts=dashboardData?.recentAttempts||[];
    $('#recentAdminLogins').innerHTML=logs.slice(0,30).map(x=>`<div class="admin-feed-row"><span>${esc(x.event_type)}</span><div><b>${esc(x.email)}</b><small>${fmtDate(x.created_at)}</small></div></div>`).join('')||'<p class="muted">No login events yet.</p>';
    $('#recentAdminActivity').innerHTML=acts.slice(0,30).map(x=>`<div class="admin-feed-row"><span>${esc(x.event_type)}</span><div><b>${esc(x.full_name||x.email||'User')}</b><small>${esc(x.resource_title||x.resource_id||'')} · ${fmtDate(x.created_at)}</small></div></div>`).join('')||'<p class="muted">No activity records yet.</p>';
    $('#recentAdminAttempts').innerHTML=atts.slice(0,30).map(x=>`<div class="admin-feed-row"><span>${Number(x.score||0).toFixed(2)}</span><div><b>${esc(x.full_name)} · ${esc(x.paper_title)}</b><small>Attempt ${fmtNum(x.attempt_number)} · ${pct(x.accuracy)} accuracy · ${fmtDate(x.attempted_at)}</small></div></div>`).join('')||'<p class="muted">No quiz attempts yet.</p>';
    const ssbEvents=acts.filter(x=>String(x.event_type||'').startsWith('ssb_'));
    const ssbAttempts=atts.filter(x=>String(x.paper_id||'').startsWith('ssb-oir-'));
    const ssbActivity=$('#recentAdminSSBActivity'),ssbResults=$('#recentAdminSSBAttempts');
    if(ssbActivity){
      ssbActivity.innerHTML=ssbEvents.slice(0,30).map(x=>`<div class="admin-feed-row"><span>${esc(String(x.event_type||'').replace(/^ssb_/,'').replaceAll('_',' '))}</span><div><b>${esc(x.full_name||x.email||'Registered User')}</b><small>${esc(x.resource_title||x.resource_id||'SSB Practice')} · ${fmtDate(x.created_at)}</small>${x.email?`<button class="admin-mini-btn" type="button" data-ssb-email="${esc(x.email)}">Open User Record</button>`:''}</div></div>`).join('')||'<p class="muted">No recent SSB practice activity yet. New sessions will appear here after registered candidates begin practising.</p>';
      $$('[data-ssb-email]',ssbActivity).forEach(b=>b.addEventListener('click',()=>openStudentByEmail(b.dataset.ssbEmail)));
    }
    if(ssbResults){
      ssbResults.innerHTML=ssbAttempts.slice(0,20).map(x=>`<div class="admin-feed-row"><span>${Number(x.score||0).toFixed(0)}/80</span><div><b>${esc(x.full_name||'Registered User')} · ${esc(x.paper_title||'OIR Mock')}</b><small>Attempt ${fmtNum(x.attempt_number)} · ${pct(x.accuracy)} answered accuracy · ${fmtDate(x.attempted_at)}</small>${x.email?`<button class="admin-mini-btn" type="button" data-ssb-email="${esc(x.email)}">Open User Record</button>`:''}</div></div>`).join('')||'<p class="muted">No recorded OIR mock results yet.</p>';
      $$('[data-ssb-email]',ssbResults).forEach(b=>b.addEventListener('click',()=>openStudentByEmail(b.dataset.ssbEmail)));
    }
    const overview=$('#adminOverviewAttempts');
    if(overview){
      overview.innerHTML=atts.slice(0,8).map(x=>`<div class="admin-overview-attempt"><div><b>${esc(x.full_name||'User')}</b><small>${esc(x.paper_title||'Test')} · Attempt ${fmtNum(x.attempt_number)} · ${pct(x.accuracy)} · ${fmtDate(x.attempted_at)}</small></div><div><strong>${Number(x.score||0).toFixed(2)}</strong>${x.email?`<button class="admin-mini-btn" type="button" data-overview-email="${esc(x.email)}">User</button>`:''}</div></div>`).join('')||'<p class="muted">No quiz attempts yet.</p>';
      $$('[data-overview-email]',overview).forEach(b=>b.addEventListener('click',()=>openStudentByEmail(b.dataset.overviewEmail)));
    }
  }

  async function loadDashboard(){
    setScreen('dashboard');$('#adminDashboard').classList.add('admin-loading');mark('Loading administrator dashboard…');
    try{
      const d=await api('dashboard');dashboardData=d;
      $('#adminIdentity').textContent=d.admin.displayName+' · '+d.admin.email;
      $('#adminMfaState').textContent=d.admin.requireMfa?'2-Step Verification: ON':'2-Step Verification: Optional';
      $('#enableMfaBtn').classList.toggle('hidden',!!d.admin.requireMfa);
      renderSummary(d.summary||{});fillFilters(d.students||[]);renderStudents();renderRecent();renderBatch();
      mark('Dashboard updated.','ok');
    }catch(err){if(err.code==='MFA_REQUIRED'){await showMfaChallenge();return}mark(err.message,'error')}finally{$('#adminDashboard')?.classList.remove('admin-loading')}
  }

  async function openStudent(studentId){
    const modal=$('#studentDetailModal');modal.classList.remove('hidden');$('#studentDetailContent').innerHTML='<div class="admin-detail-loading">Loading user record…</div>';
    try{
      const d=await api('student_detail',{studentId}),s=d.student,attempts=d.attempts||[],logins=d.logins||[],activity=d.activity||[];
      $('#studentDetailContent').innerHTML=`<div class="student-detail-head"><div><div class="section-kicker">User Record</div><h2>${esc(s.full_name)}</h2><p>${esc(s.email)}</p></div><button class="modal-close" id="studentModalClose2" aria-label="Close">×</button></div>
      <div class="student-profile-grid"><div><span>User Type</span><b>${esc((s.user_type||'STUDENT')==='TEACHER'?'Teacher':(s.user_type||'STUDENT')==='OTHER'?'Other User':'Student')}</b></div><div><span>Class</span><b>${(s.user_type||'STUDENT')==='STUDENT'?esc(s.class_name||'—'):'—'}</b></div><div><span>State/UT</span><b>${esc(s.state_ut||'—')}</b></div><div><span>PIN Code</span><b>${esc(s.pincode||'—')}</b></div><div><span>School</span><b>${esc(s.school_none?'NONE':(s.school_name||'—'))}</b></div><div><span>Registered</span><b>${fmtDate(s.registered_at)}</b></div><div><span>Last Login</span><b>${fmtDate(s.last_login_at)}</b></div><div><span>Login Count</span><b>${fmtNum(s.login_count)}</b></div></div>
      <div class="admin-detail-section"><h3>Test Attempts (${attempts.length})</h3><div class="detail-table-wrap"><table class="admin-table compact"><thead><tr><th>Paper</th><th>Attempt</th><th>Score</th><th>%</th><th>Accuracy</th><th>Correct</th><th>Wrong</th><th>Left</th><th>Time</th><th>Date</th><th>Result</th></tr></thead><tbody>${attempts.map((a,i)=>`<tr><td>${esc(a.paper_title)}</td><td>${fmtNum(a.attempt_number)}</td><td>${Number(a.score||0).toFixed(2)}</td><td>${pct(a.overall_percent??a.overallPercent??0)}</td><td>${pct(a.accuracy)}</td><td>${fmtNum(a.correct_count)}</td><td>${fmtNum(a.incorrect_count)}</td><td>${fmtNum(a.unattempted_count)}</td><td>${fmtDuration(a.duration_seconds)}</td><td>${fmtDate(a.attempted_at)}</td><td><button class="admin-mini-btn primary" type="button" data-user-attempt="${i}">Result Sheet</button></td></tr>`).join('')||'<tr><td colspan="11">No attempts yet.</td></tr>'}</tbody></table></div></div>
      <div class="admin-detail-columns"><div class="admin-detail-section"><h3>Login History (${logins.length})</h3><div class="admin-feed">${logins.slice(0,50).map(x=>`<div class="admin-feed-row"><span>${esc(x.event_type)}</span><div><b>${esc(x.email)}</b><small>${fmtDate(x.created_at)}</small></div></div>`).join('')||'<p class="muted">No login records.</p>'}</div></div><div class="admin-detail-section"><h3>Learning Activity (${activity.length})</h3><div class="admin-feed">${activity.slice(0,50).map(x=>`<div class="admin-feed-row"><span>${esc(x.event_type)}</span><div><b>${esc(x.resource_title||x.resource_id||'Activity')}</b><small>${fmtDate(x.created_at)}</small></div></div>`).join('')||'<p class="muted">No activity records.</p>'}</div></div></div>`;
      $('#studentModalClose2').addEventListener('click',()=>modal.classList.add('hidden'));
      $$('[data-user-attempt]',$('#studentDetailContent')).forEach(b=>b.addEventListener('click',()=>openResultSheet(s,attempts[Number(b.dataset.userAttempt)])));
    }catch(err){$('#studentDetailContent').innerHTML=`<p class="admin-error-box">${esc(err.message)}</p>`}
  }

  function openStudentByEmail(email){
    const target=String(email||'').trim().toLowerCase();
    const s=(dashboardData?.students||[]).find(x=>String(x.email||'').trim().toLowerCase()===target);
    if(!s){mark('User record is not available in the current dashboard data. Refresh once and try again.','error');return;}
    openStudent(s.student_id);
  }

  function openResultSheet(student,attempt){
    if(!attempt)return;
    const modal=$('#attemptResultModal'),box=$('#attemptResultContent');if(!modal||!box)return;
    const overall=Number(attempt.overall_percent??attempt.overallPercent??0),max=attempt.max_marks??attempt.total_marks??attempt.maxMarks??'',paper=attempt.paper_title||attempt.paperTitle||'Test Result';
    const role=(student?.user_type||'STUDENT')==='TEACHER'?'Teacher':(student?.user_type||'STUDENT')==='OTHER'?'Other User':'Student';
    box.innerHTML=`<div class="admin-attempt-sheet"><div class="admin-attempt-sheet-head"><div><div class="section-kicker">Individual Result Sheet</div><h2>${esc(paper)}</h2><p>${esc(student?.full_name||attempt.full_name||'User')} · ${esc(student?.email||attempt.email||'')}</p></div><button class="modal-close" id="attemptResultClose2" aria-label="Close">×</button></div>
      <div class="admin-attempt-metrics"><div class="admin-attempt-metric"><span>Score</span><b>${Number(attempt.score||0).toFixed(2)}${max!==''?' / '+esc(max):''}</b></div><div class="admin-attempt-metric"><span>Percentage</span><b>${overall.toFixed(1)}%</b></div><div class="admin-attempt-metric"><span>Accuracy</span><b>${Number(attempt.accuracy||0).toFixed(1)}%</b></div><div class="admin-attempt-metric"><span>Attempt No.</span><b>${fmtNum(attempt.attempt_number||1)}</b></div><div class="admin-attempt-metric"><span>Correct</span><b>${fmtNum(attempt.correct_count)}</b></div><div class="admin-attempt-metric"><span>Wrong</span><b>${fmtNum(attempt.incorrect_count)}</b></div><div class="admin-attempt-metric"><span>Unattempted</span><b>${fmtNum(attempt.unattempted_count)}</b></div><div class="admin-attempt-metric"><span>Time Taken</span><b>${fmtDuration(attempt.duration_seconds)}</b></div></div>
      <div class="admin-attempt-sheet-meta"><div><span>User Type</span><b>${esc(role)}</b></div><div><span>Class</span><b>${esc(student?.class_name||attempt.class_name||'—')}</b></div><div><span>School</span><b>${esc(student?.school_name||student?.school||attempt.school||'—')}</b></div><div><span>State / UT</span><b>${esc(student?.state_ut||attempt.state_ut||'—')}</b></div><div><span>Attempted On</span><b>${fmtDate(attempt.attempted_at)}</b></div><div><span>Paper Type</span><b>${esc(attempt.paper_type||'Practice Test')}</b></div></div>
      <div class="admin-attempt-sheet-actions"><button class="btn btn-outline" type="button" id="attemptResultPrint">Print Result Sheet</button><button class="btn btn-primary" type="button" id="attemptResultClose3">Close</button></div></div>`;
    modal.classList.remove('hidden');
    const close=()=>modal.classList.add('hidden');
    $('#attemptResultClose2')?.addEventListener('click',close);$('#attemptResultClose3')?.addEventListener('click',close);
    $('#attemptResultPrint')?.addEventListener('click',()=>printResultSheet());
  }

  function printResultSheet(){
    const html=$('#attemptResultContent')?.innerHTML;if(!html)return;
    const w=window.open('','_blank','width=950,height=760');if(!w){mark('Allow pop-ups once to print the result sheet.','error');return;}
    w.document.write('<!doctype html><html><head><title>Result Sheet</title><style>body{font-family:Arial,sans-serif;color:#172133;padding:28px}button{display:none}.section-kicker{font-size:11px;text-transform:uppercase;font-weight:700;color:#946a18}.admin-attempt-sheet-head{border-bottom:1px solid #ddd;padding-bottom:12px}.admin-attempt-sheet-head h2{margin:4px 0}.admin-attempt-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin:16px 0}.admin-attempt-metric,.admin-attempt-sheet-meta div{border:1px solid #ddd;border-radius:8px;padding:10px}.admin-attempt-metric span,.admin-attempt-sheet-meta span{display:block;font-size:9px;text-transform:uppercase;color:#667}.admin-attempt-metric b{display:block;font-size:18px;margin-top:4px}.admin-attempt-sheet-meta{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.admin-attempt-sheet-meta b{display:block;margin-top:3px}</style></head><body>'+html+'<script>window.onload=()=>window.print();<\/script></body></html>');
    w.document.close();
  }

  function exportCsv(){
    const rows=dashboardData?.students||[];if(!rows.length){mark('No user records to export.','error');return}
    const headers=['Name','Email','User Type','Class','State/UT','PIN Code','School','Registered At','Last Login','Login Count','Total Attempts','Unique Papers','Average Accuracy','Best Score','First Accuracy','Latest Accuracy','Growth Points','Last Activity'];
    const val=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
    const lines=[headers.map(val).join(',')].concat(rows.map(x=>[x.full_name,x.email,x.user_type||'STUDENT',x.class_name,x.state_ut,x.pincode,x.school,x.registered_at,x.last_login_at,x.login_count,x.total_attempts,x.unique_papers_attempted,x.average_accuracy,x.best_score,x.first_accuracy,x.latest_accuracy,x.growth_points,x.last_activity_at].map(val).join(',')));
    const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Mastering-NDA-User-Performance-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);mark('User performance CSV downloaded.','ok');
  }

  function bind(){
    if($('#batchManage'))bindBatchPicker();
    $('#batchExport')?.addEventListener('click',exportBatch);
    $('#adminLoginForm').addEventListener('submit',signIn);$('#adminActivateForm').addEventListener('submit',activateAdmin);$('#adminRecoveryForm').addEventListener('submit',updatePassword);$('#mfaChallengeForm').addEventListener('submit',verifyMfa);$('#mfaSetupForm').addEventListener('submit',confirmMfaEnrollment);
    $('#forgotPasswordBtn').addEventListener('click',forgotPassword);$('#adminLogoutBtn').addEventListener('click',signOut);$('#adminRefreshBtn').addEventListener('click',loadDashboard);$('#enableMfaBtn').addEventListener('click',beginMfaEnrollment);$('#exportStudentsBtn').addEventListener('click',exportCsv);
    $('#showActivateBtn').addEventListener('click',()=>{setScreen('activate');$('#activateEmail').value=APPROVED_ADMIN;mark('First-time administrator setup requires email verification.')});$('#backToLoginBtn').addEventListener('click',()=>{setScreen('login');mark('')});
    ['#adminSearch','#adminRoleFilter','#adminClassFilter','#adminStateFilter','#adminSortUsers'].forEach(sel=>$(sel)?.addEventListener(sel==='#adminSearch'?'input':'change',renderStudents));
    $('#studentDetailModal').addEventListener('click',e=>{if(e.target.id==='studentDetailModal'||e.target.id==='studentModalClose')$('#studentDetailModal').classList.add('hidden')});
    $('#attemptResultModal')?.addEventListener('click',e=>{if(e.target.id==='attemptResultModal')$('#attemptResultModal').classList.add('hidden')});
  }

  window.MNEAdminCore={openStudent,openStudentByEmail,openResultSheet};

  async function init(){
    bind();$('#adminLoginEmail').value=APPROVED_ADMIN;$('#activateEmail').value=APPROVED_ADMIN;
    sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){setScreen('recovery');mark('Choose a new administrator password.') }});
    if(new URLSearchParams(location.search).get('recovery')==='1'){
      const {data:{session}}=await sb.auth.getSession();if(session){setScreen('recovery');mark('Choose a new administrator password.');return}
    }
    const {data:{session}}=await sb.auth.getSession();
    if(session){await enterAdmin()}else{setScreen('login');if(new URLSearchParams(location.search).get('confirmed')==='1')mark('Email confirmed. Sign in with your administrator password.','ok')}
  }
  document.addEventListener('DOMContentLoaded',init);
})();
