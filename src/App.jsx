import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  MessageCircle, Heart, Search, Plus, Sparkles, Flame, Clock3, ShieldCheck,
  Coffee, X, Send, Menu, ChevronDown, Hash, Info, Flag, LockKeyhole,
  CheckCircle2, CircleAlert, LogOut, Copy, RefreshCw, UserRound, ArrowUp, ArrowDown
} from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const seed = [
  { id:'sample-1', category:'課業求救', title:'有人也覺得這週作業量有點太滿嗎…', body:'不是不想努力，只是報告、考試全部擠在一起，想問問大家都怎麼安排時間？', author:'夜貓同學', created_at:new Date(Date.now()-1000*60*18).toISOString(), likes:24, comments:8 },
  { id:'sample-2', category:'校園日常', title:'今天在圖書館遇到一隻超親人的貓', body:'牠在門口曬太陽，整個下午心情都被療癒了。希望牠每天都平平安安！', author:'匿名訪客', created_at:new Date(Date.now()-1000*60*60*2).toISOString(), likes:56, comments:12 },
  { id:'sample-3', category:'求推薦', title:'求推薦校園附近安靜讀書的地方', body:'希望有插座、座位舒服一點，飲料不是必要條件（但有更好）。', author:'咖啡因不足', created_at:new Date(Date.now()-1000*60*60*5).toISOString(), likes:17, comments:5 },
  { id:'sample-4', category:'心情樹洞', title:'給今天努力撐過來的自己一個掌聲', body:'不一定每天都要很厲害，願意再試一次就已經很棒了。', author:'一顆小星星', created_at:new Date(Date.now()-1000*60*60*9).toISOString(), likes:89, comments:16 }
];
const reportReasons = ['霸凌或人身攻擊','個人資料或隱私','仇恨或歧視','不實或誤導內容','垃圾訊息','其他'];
const avatarChoices = [{id:'spark',label:'森林綠',color:'#315c46'},{id:'cloud',label:'海霧藍',color:'#6b91b8'},{id:'moon',label:'薰衣草紫',color:'#9b8bb8'},{id:'leaf',label:'珊瑚橘',color:'#d98f83'},{id:'coffee',label:'奶油黃',color:'#d8b75e'},{id:'star',label:'霧灰藍',color:'#7b8b95'}];
const prettyTime = (value) => {
  const mins=Math.max(1,Math.floor((Date.now()-new Date(value).getTime())/60000));
  return mins<60 ? mins+' 分鐘前' : mins<1440 ? Math.floor(mins/60)+' 小時前' : Math.floor(mins/1440)+' 天前';
};

function AuthorAvatar({url,id}) {
  const choice=avatarChoices.find(a=>a.id===id)||avatarChoices[0];
  return url
    ? <img className="author-avatar" src={url} alt="" loading="lazy"/>
    : <span className="author-avatar author-avatar-default" style={{backgroundColor:choice.color}} aria-hidden="true"/>;
}

export default function App() {
  const [posts,setPosts]=useState(seed), [category,setCategory]=useState('全部貼文');
  const defaultCategories=['校園日常','課業求救','求推薦','心情樹洞','活動情報','閒聊'];
  const [categoryRows,setCategoryRows]=useState(defaultCategories.map((name,i)=>({id:'default-'+i,name,sort_order:i+1,is_active:true})));
  const [newCategoryName,setNewCategoryName]=useState('');
  const categories=useMemo(()=>['全部貼文',...categoryRows.filter(x=>x.is_active).sort((a,b)=>a.sort_order-b.sort_order).map(x=>x.name)],[categoryRows]);
  const [sort,setSort]=useState('最新'), [query,setQuery]=useState('');
  const [composer,setComposer]=useState(false), [title,setTitle]=useState(''), [body,setBody]=useState(''), [postCategory,setPostCategory]=useState('校園日常');
  const [liked,setLiked]=useState([]), [busy,setBusy]=useState(false), [notice,setNotice]=useState('');
  const [postsLoading,setPostsLoading]=useState(false), [hasMorePosts,setHasMorePosts]=useState(false), [likeBusy,setLikeBusy]=useState(false);
  const POSTS_PAGE_SIZE=30;
  const [mobileNav,setMobileNav]=useState(false);
  const [activePost,setActivePost]=useState(null), [postComments,setPostComments]=useState([]), [commentBody,setCommentBody]=useState('');
  const [reportTarget,setReportTarget]=useState(null), [reportReason,setReportReason]=useState(reportReasons[0]);
  const [session,setSession]=useState(null), [isAdmin,setIsAdmin]=useState(false), [adminOpen,setAdminOpen]=useState(false);
  const [authReady,setAuthReady]=useState(false), [authMode,setAuthMode]=useState('login');
  const [authEmail,setAuthEmail]=useState(''), [authPassword,setAuthPassword]=useState(''), [authCode,setAuthCode]=useState('');
  const [authBusy,setAuthBusy]=useState(false), [authMessage,setAuthMessage]=useState('');
  const [adminMessage,setAdminMessage]=useState('');
  const [passwordRecovery,setPasswordRecovery]=useState(()=>typeof window!=='undefined'&&window.location.hash.includes('type=recovery'));
  const [recoveryPassword,setRecoveryPassword]=useState(''), [recoveryConfirm,setRecoveryConfirm]=useState('');
  const [accountCurrentPassword,setAccountCurrentPassword]=useState(''), [accountNewPassword,setAccountNewPassword]=useState(''), [accountConfirmPassword,setAccountConfirmPassword]=useState('');
  const [passwordBusy,setPasswordBusy]=useState(false), [passwordMessage,setPasswordMessage]=useState('');
  const [pendingPosts,setPendingPosts]=useState([]), [pendingComments,setPendingComments]=useState([]), [openReports,setOpenReports]=useState([]);
  const [reviewHistory,setReviewHistory]=useState([]), [historyLoading,setHistoryLoading]=useState(false);
  const [adminTab,setAdminTab]=useState('posts'), [adminLoading,setAdminLoading]=useState(false);
  const [adminRiskFilter,setAdminRiskFilter]=useState('all');
  const [accountOpen,setAccountOpen]=useState(false), [profile,setProfile]=useState(null);
  const [profileNickname,setProfileNickname]=useState(''), [profileAvatar,setProfileAvatar]=useState('spark');
  const [profileBusy,setProfileBusy]=useState(false), [profileMessage,setProfileMessage]=useState('');
  const [avatarUploading,setAvatarUploading]=useState(false);
  const [memberProfiles,setMemberProfiles]=useState([]), [memberActions,setMemberActions]=useState([]), [memberRestrictions,setMemberRestrictions]=useState([]);
  const [selectedMember,setSelectedMember]=useState(null), [moderationReason,setModerationReason]=useState(''), [memberModerationBusy,setMemberModerationBusy]=useState(false);
  const [memberRestriction,setMemberRestriction]=useState(null), [myModerationActions,setMyModerationActions]=useState([]);
  const [memberSearch,setMemberSearch]=useState(''), [memberStatusFilter,setMemberStatusFilter]=useState('all');
  const [adminActivityLogs,setAdminActivityLogs]=useState([]), [activityLoading,setActivityLoading]=useState(false), [activityLogWarning,setActivityLogWarning]=useState(false);
  const [activitySearch,setActivitySearch]=useState(''), [activityActionFilter,setActivityActionFilter]=useState('all'), [activityDateSort,setActivityDateSort]=useState('newest');

  async function loadCategories(){
    if(!supabase || !session?.user?.id) return;
    const {data,error}=await supabase.from('post_categories').select('id,name,sort_order,is_active').order('sort_order',{ascending:true}).order('name');
    if(!error && data?.length) setCategoryRows(data.map(row=>({...row,originalName:row.name})));
  }

  async function loadPosts() {
    if(!supabase || postsLoading) return;
    setPostsLoading(true);
    const {data,error}=await supabase.from('posts').select('id,category,title,body,author,author_avatar_url,author_avatar_id,created_at,likes,comments').eq('status','approved').order('created_at',{ascending:false}).range(0,POSTS_PAGE_SIZE-1);
    setPostsLoading(false);
    if(error){setNotice('貼文載入失敗，請稍後重新整理。');return;}
    setPosts(data||[]);
    setHasMorePosts((data||[]).length===POSTS_PAGE_SIZE);
  }

  async function loadMorePosts() {
    if(!supabase || postsLoading || !hasMorePosts) return;
    setPostsLoading(true);
    const from=posts.length;
    const {data,error}=await supabase.from('posts').select('id,category,title,body,author,author_avatar_url,author_avatar_id,created_at,likes,comments').eq('status','approved').order('created_at',{ascending:false}).range(from,from+POSTS_PAGE_SIZE-1);
    setPostsLoading(false);
    if(error){setNotice('載入更多貼文失敗，請稍後再試。');return;}
    setPosts(old=>[...old,...(data||[]).filter(item=>!old.some(existing=>existing.id===item.id))]);
    setHasMorePosts((data||[]).length===POSTS_PAGE_SIZE);
  }

  async function loadLikedPosts(userId) {
    if(!supabase || !userId) {setLiked([]);return;}
    const {data,error}=await supabase.from('post_likes').select('post_id').eq('user_id',userId);
    if(!error) setLiked((data||[]).map(row=>row.post_id));
  }

  async function loadComments(postId) {
    if(!supabase || !postId || String(postId).startsWith('sample-')) { setPostComments([]); return; }
    const {data,error}=await supabase.from('post_comments').select('id,body,author,author_avatar_url,author_avatar_id,created_at').eq('post_id',postId).eq('status','approved').order('created_at',{ascending:true}).limit(80);
    if(!error && data) setPostComments(data);
  }

  async function writeAdminActivity(actionType,targetType,targetLabel,details=''){
    if(!supabase||!isAdmin||!session?.user?.id)return false;
    const {error}=await supabase.from('admin_activity_logs').insert({actor_user_id:session.user.id,actor_label:profile?.nickname||'管理員',action_type:actionType,target_type:targetType,target_label:String(targetLabel||'').slice(0,160),details:String(details||'').slice(0,1000)});
    if(error){setActivityLogWarning(true);return false;}
    setActivityLogWarning(false);
    return true;
  }

  async function loadActivityLogs(){
    if(!supabase||!isAdmin)return;
    setActivityLoading(true);
    const {data,error}=await supabase.from('admin_activity_logs').select('id,actor_label,action_type,target_type,target_label,details,created_at').order('created_at',{ascending:false}).limit(300);
    if(!error)setAdminActivityLogs(data||[]);else setNotice('管理操作紀錄載入失敗，請稍後重新整理。');
    setActivityLoading(false);
  }

  async function loadMembers(){
    if(!supabase||!isAdmin)return;
    setAdminLoading(true);
    const [profilesResult,actionsResult,restrictionsResult]=await Promise.all([
      supabase.from('profiles').select('user_id,nickname,created_at').order('created_at',{ascending:false}).limit(300),
      supabase.from('member_moderation_actions').select('id,target_user_id,action,reason,duration_hours,created_at').order('created_at',{ascending:false}).limit(1000),
      supabase.from('member_restrictions').select('user_id,restriction_type,reason,starts_at,ends_at,created_at').limit(500)
    ]);
    if(!profilesResult.error)setMemberProfiles(profilesResult.data||[]);
    if(!actionsResult.error)setMemberActions(actionsResult.data||[]);
    if(!restrictionsResult.error)setMemberRestrictions(restrictionsResult.data||[]);
    if(profilesResult.error||actionsResult.error||restrictionsResult.error)setNotice('會員管理資料載入不完整，請重新整理。');
    setAdminLoading(false);
  }

  async function applyMemberViolation(targetUserId,confirmPermanent=false){
    if(!supabase||!isAdmin||!moderationReason.trim())return;
    if(!confirmPermanent){
      const target=memberProfiles.find(member=>member.user_id===targetUserId);
      const priorCount=memberActions.filter(action=>action.target_user_id===targetUserId&&['warning','temporary_suspension','permanent_ban'].includes(action.action)).length;
      const nextNumber=priorCount+1;
      const consequence=nextNumber===1?'警告':nextNumber===2?'暫停使用 24 小時':nextNumber===3?'暫停使用 7 天':nextNumber===4?'暫停使用 30 天':'永久停權（將再進行一次獨立確認）';
      const approved=window.confirm('請再次確認會員處分：\\n會員：'+(target?.nickname||'匿名同學')+'\\n累計確認違規：第 '+nextNumber+' 次\\n預計處分：'+consequence+'\\n原因：'+moderationReason.trim()+'\\n\\n只有已查證的違規才可記錄。確定送出嗎？');
      if(!approved)return;
    }
    setMemberModerationBusy(true);
    const {data,error}=await supabase.functions.invoke('caf-member-moderation',{body:{action:'apply_violation',target_user_id:targetUserId,reason:moderationReason.trim(),confirm_permanent:confirmPermanent}});
    if(error){setMemberModerationBusy(false);setNotice('處分執行失敗，請確認權限或稍後重試。');return;}
    if(data?.requires_confirmation){
      const approved=window.confirm('這是第 5 次確認違規，將執行永久停權。此決定會阻止該會員登入 CAF。確定繼續嗎？');
      if(approved){
        const result=await supabase.functions.invoke('caf-member-moderation',{body:{action:'apply_violation',target_user_id:targetUserId,reason:moderationReason.trim(),confirm_permanent:true}});
        if(result.error){setMemberModerationBusy(false);setNotice('永久停權執行失敗，請重新整理確認狀態。');return;}
        setNotice('已完成第 5 次違規處分：永久停權。');
      }else{
        setMemberModerationBusy(false);setNotice('已取消永久停權，沒有新增處分紀錄。');return;
      }
    }else{
      const labels={warning:'警告',temporary_suspension:'暫停使用'};
      const duration=data?.duration_hours;
      const durationLabel=duration===24?'24 小時':duration===168?'7 天':duration===720?'30 天':'';
      setNotice(data?.action==='warning'?'已記錄第 1 次違規並發出警告。':`已完成第 ${data?.violation_number||''} 次違規處分：${labels[data?.action]||'處分'} ${durationLabel}。`);
    }
    const latestAction=data?.action||'永久停權';
    const targetNickname=memberProfiles.find(member=>member.user_id===targetUserId)?.nickname||'匿名同學';
    await writeAdminActivity('會員違規處分','會員',targetNickname+'（'+String(targetUserId).slice(0,8)+'）','已記錄第 '+(data?.violation_number||5)+' 次確認違規；處分類型：'+latestAction+'。');
    setSelectedMember(null);setModerationReason('');setMemberModerationBusy(false);await loadMembers();
  }

  async function revokeMemberSuspension(targetUserId){
    if(!supabase||!isAdmin)return;
    const reason=window.prompt('請填寫解除停權原因（至少 3 個字）：','經管理員複核後解除');
    if(!reason||reason.trim().length<3)return;
    if(!window.confirm('確定解除這位會員目前的暫時停權？'))return;
    setMemberModerationBusy(true);
    const {error}=await supabase.functions.invoke('caf-member-moderation',{body:{action:'revoke_suspension',target_user_id:targetUserId,reason:reason.trim()}});
    setMemberModerationBusy(false);
    if(error){setNotice('解除停權失敗，請重新整理確認狀態。');return;}
    const targetNickname=memberProfiles.find(member=>member.user_id===targetUserId)?.nickname||'匿名同學';
    await writeAdminActivity('解除暫時停權','會員',targetNickname+'（'+String(targetUserId).slice(0,8)+'）','管理員解除暫時停權。');
    setNotice('已解除暫時停權，並保留處理紀錄。');await loadMembers();
  }

  async function loadReviewHistory(){
    if(!supabase||!isAdmin)return;
    setHistoryLoading(true);
    const {data,error}=await supabase.from('moderation_review_history').select('id,content_type,content_id,ai_risk_level,ai_risk_reason,final_status,decision_match,reviewed_at').order('reviewed_at',{ascending:false}).limit(100);
    if(!error)setReviewHistory(data||[]);
    setHistoryLoading(false);
  }

  async function loadAdminData() {
    if(!supabase || !isAdmin) return;
    setAdminLoading(true);
    const [p,c,r]=await Promise.all([
      supabase.from('posts').select('id,title,body,category,created_at,ai_risk_level,ai_risk_reason,report_count,report_review_rounds,status').in('status',['pending','reported_hidden','reported_final']).order('ai_risk_level',{ascending:false,nullsFirst:false}).order('created_at',{ascending:true}).limit(150),
      supabase.from('post_comments').select('id,body,post_id,created_at,ai_risk_level,ai_risk_reason,report_count,report_review_rounds,status,posts(title)').in('status',['pending','reported_hidden','reported_final']).order('ai_risk_level',{ascending:false,nullsFirst:false}).order('created_at',{ascending:true}).limit(150),
      supabase.from('post_reports').select('id,target_type,target_id,reason,created_at').eq('status','open').order('created_at',{ascending:true}).limit(200)
    ]);
    if(!p.error) setPendingPosts(p.data||[]);
    if(!c.error) setPendingComments(c.data||[]);
    if(!r.error) {
      const reports=r.data||[];
      const groups=new Map();
      reports.forEach(report=>{
        const key=report.target_type+':'+report.target_id;
        if(!groups.has(key)) groups.set(key,{...report,report_total:0,reasons:[]});
        const group=groups.get(key);
        group.report_total+=1;
        if(!group.reasons.includes(report.reason)) group.reasons.push(report.reason);
      });
      const grouped=[...groups.values()];
      const postIds=grouped.filter(x=>x.target_type==='post').map(x=>x.target_id);
      const commentIds=grouped.filter(x=>x.target_type==='comment').map(x=>x.target_id);
      const [postTargets,commentTargets]=await Promise.all([
        postIds.length?supabase.from('posts').select('id,title,body,report_count,report_review_rounds,status,ai_risk_level,ai_risk_reason').in('id',postIds):Promise.resolve({data:[]}),
        commentIds.length?supabase.from('post_comments').select('id,body,report_count,report_review_rounds,status,ai_risk_level,ai_risk_reason').in('id',commentIds):Promise.resolve({data:[]})
      ]);
      const targetMap=new Map();
      (postTargets.data||[]).forEach(x=>targetMap.set(x.id,x));
      (commentTargets.data||[]).forEach(x=>targetMap.set(x.id,x));
      setOpenReports(grouped.map(x=>({...x,...(targetMap.get(x.target_id)||{}),target_preview:targetMap.has(x.target_id)?(x.target_type==='post'?targetMap.get(x.target_id).title+' — '+targetMap.get(x.target_id).body:targetMap.get(x.target_id).body):'原內容目前無法讀取（可能已被移除）'})));
    }
    setAdminLoading(false);
  }

  useEffect(()=>{
    if(!supabase) return;
    let active=true;
    supabase.auth.getSession().then(({data})=>{if(active){setSession(data.session);setAuthReady(true);}});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,nextSession)=>{setSession(nextSession);setAuthReady(true);if(event==='PASSWORD_RECOVERY')setPasswordRecovery(true);});
    return ()=>{active=false;subscription.unsubscribe();};
  },[]);

  useEffect(()=>{ if(session?.user?.id){loadPosts();loadCategories();loadLikedPosts(session.user.id);} else {setPosts(seed);setLiked([]);setHasMorePosts(false);} },[session?.user?.id]);

  useEffect(()=>{
    let active=true;
    async function loadProfile(){
      if(!session?.user?.id || !supabase){setProfile(null);return;}
      const {data,error}=await supabase.from('profiles').select('user_id,nickname,avatar_id,avatar_url,created_at').eq('user_id',session.user.id).maybeSingle();
      if(active && !error && data){setProfile(data);setProfileNickname(data.nickname||'');setProfileAvatar(data.avatar_id||'spark');}
    }
    loadProfile();
    return ()=>{active=false;};
  },[session?.user?.id]);

  useEffect(()=>{
    let active=true;
    async function loadMyModerationActions(){
      if(!session?.user?.id||!supabase){setMyModerationActions([]);return;}
      const {data,error}=await supabase.from('member_moderation_actions').select('id,action,reason,duration_hours,created_at').eq('target_user_id',session.user.id).order('created_at',{ascending:false}).limit(20);
      if(active&&!error)setMyModerationActions(data||[]);
    }
    loadMyModerationActions();
    return ()=>{active=false;};
  },[session?.user?.id]);

  useEffect(()=>{
    let active=true;
    async function checkAdmin(){
      if(!session?.user?.id || !supabase){setIsAdmin(false);return;}
      const {data,error}=await supabase.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();
      if(active) setIsAdmin(!error && !!data);
    }
    checkAdmin();
    return ()=>{active=false;};
  },[session?.user?.id]);

  useEffect(()=>{ if(activePost) loadComments(activePost.id); },[activePost?.id]);
  useEffect(()=>{ if(isAdmin){ if(adminTab==='members')loadMembers(); else if(adminTab==='activity')loadActivityLogs(); else loadAdminData(); } },[isAdmin,adminOpen,adminTab]);

  useEffect(()=>{
    let active=true;
    async function checkRestriction(){
      if(!session?.user?.id||!supabase){setMemberRestriction(null);return;}
      const {data,error}=await supabase.from('member_restrictions').select('restriction_type,reason,starts_at,ends_at').eq('user_id',session.user.id).maybeSingle();
      if(active&&!error&&data){const isActive=new Date(data.starts_at)<=new Date()&&(!data.ends_at||new Date(data.ends_at)>new Date());setMemberRestriction(isActive?{...data,active:true}:null);}
      else if(active)setMemberRestriction(null);
    }
    checkRestriction();
    return ()=>{active=false;};
  },[session?.user?.id]);

  const visible=useMemo(()=>posts.filter(p=>(category==='全部貼文'||p.category===category) && (p.title+' '+p.body).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).sort((a,b)=>sort==='熱門'?(b.likes||0)-(a.likes||0):new Date(b.created_at)-new Date(a.created_at)),[posts,category,query,sort]);
  const adminCategoryRows=useMemo(()=>categoryRows.filter(x=>!String(x.id).startsWith('default-')).sort((a,b)=>Number(b.is_active)-Number(a.is_active)||a.sort_order-b.sort_order),[categoryRows]);
  const activeAdminCategoryCount=adminCategoryRows.filter(x=>x.is_active).length;
  const filterByRisk=(items)=>items.filter(item=>adminRiskFilter==='all'||(adminRiskFilter==='unrated'?!item.ai_risk_level:Number(item.ai_risk_level)===Number(adminRiskFilter)));
  const filteredPendingPosts=useMemo(()=>filterByRisk(pendingPosts),[pendingPosts,adminRiskFilter]);
  const filteredPendingComments=useMemo(()=>filterByRisk(pendingComments),[pendingComments,adminRiskFilter]);
  const filteredOpenReports=useMemo(()=>filterByRisk(openReports),[openReports,adminRiskFilter]);
  const filteredMemberProfiles=useMemo(()=>memberProfiles.filter(member=>{
    const term=memberSearch.trim().toLocaleLowerCase();
    const nickname=(member.nickname||'匿名同學').toLocaleLowerCase();
    const actions=memberActions.filter(a=>a.target_user_id===member.user_id);
    const violations=actions.filter(a=>['warning','temporary_suspension','permanent_ban'].includes(a.action));
    const restriction=memberRestrictions.find(r=>r.user_id===member.user_id);
    const active=restriction&&new Date(restriction.starts_at)<=new Date()&&(!restriction.ends_at||new Date(restriction.ends_at)>new Date());
    const status=active?(restriction.restriction_type==='permanent'?'permanent':'suspended'):restriction?'expired':violations.length?'warning':'normal';
    return (!term||nickname.includes(term))&&(memberStatusFilter==='all'||status===memberStatusFilter);
  }),[memberProfiles,memberActions,memberRestrictions,memberSearch,memberStatusFilter]);
  const activityActionOptions=useMemo(()=>[...new Set(adminActivityLogs.map(item=>item.action_type).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-TW')),[adminActivityLogs]);
  const filteredActivityLogs=useMemo(()=>{
    const term=activitySearch.trim().toLocaleLowerCase();
    return adminActivityLogs.filter(item=>{
      const searchable=[item.actor_label,item.action_type,item.target_type,item.target_label,item.details].join(' ').toLocaleLowerCase();
      return (!term||searchable.includes(term))&&(activityActionFilter==='all'||item.action_type===activityActionFilter);
    }).sort((a,b)=>activityDateSort==='oldest'?new Date(a.created_at)-new Date(b.created_at):new Date(b.created_at)-new Date(a.created_at));
  },[adminActivityLogs,activitySearch,activityActionFilter,activityDateSort]);
  const moderationStats=useMemo(()=>{
    const items=[...pendingPosts,...pendingComments];
    const high=items.filter(x=>Number(x.ai_risk_level)===3).length;
    const medium=items.filter(x=>Number(x.ai_risk_level)===2).length;
    const low=items.filter(x=>Number(x.ai_risk_level)===1).length;
    const unrated=items.filter(x=>!x.ai_risk_level).length;
    const reported=items.filter(x=>['reported_hidden','reported_final'].includes(x.status)).length;
    const total=items.length;
    return {total,high,medium,low,unrated,reported,reviewed:total-unrated};
  },[pendingPosts,pendingComments]);


  async function publish(e){
    e.preventDefault();
    if(!title.trim()||!body.trim()) return;
    setBusy(true);
    if(!supabase){setNotice('資料庫尚未連線，現在是介面預覽。');setBusy(false);return;}
    const {data:createdPost,error}=await supabase.from('posts').insert({category:postCategory,title:title.trim(),body:body.trim(),author:profile?.nickname||'匿名同學',author_avatar_url:profile?.avatar_url||null,author_avatar_id:profile?.avatar_id||'spark',status:'pending'}).select('id').single();
    if(error){setBusy(false);setNotice('送出失敗，請稍後再試。');return;}
    const {error:aiError}=await supabase.functions.invoke('caf-ai-moderate',{body:{target_type:'post',target_id:createdPost.id}});
    setBusy(false);
    setNotice(aiError?'已送出！AI 評分暫時未完成，管理員仍會照常人工審核。':'已送出！AI 已完成初步評分，貼文仍須通過管理員審核後才會公開。');
    setTitle('');setBody('');setComposer(false);
  }

  async function submitComment(e){
    e.preventDefault();
    if(!activePost || !commentBody.trim() || !supabase) return;
    setBusy(true);
    const {data:createdComment,error}=await supabase.from('post_comments').insert({post_id:activePost.id,body:commentBody.trim(),author:profile?.nickname||'匿名同學',author_avatar_url:profile?.avatar_url||null,author_avatar_id:profile?.avatar_id||'spark',status:'pending'}).select('id').single();
    if(error){setBusy(false);setNotice('留言送出失敗，請稍後再試。');return;}
    const {error:aiError}=await supabase.functions.invoke('caf-ai-moderate',{body:{target_type:'comment',target_id:createdComment.id}});
    setBusy(false);
    setCommentBody('');
    setNotice(aiError?'留言已送出，AI 評分暫時未完成，管理員仍會照常人工審核。':'留言已送出，AI 已完成初步評分，仍會由管理員進行最終審核。');
  }

  async function submitReport(e){
    e.preventDefault();
    if(!reportTarget || !supabase) return;
    setBusy(true);
    const {error}=await supabase.from('post_reports').insert({target_type:reportTarget.type,target_id:reportTarget.id,reason:reportReason});
    setBusy(false);
    if(error && error.code==='23505') setNotice('你已經檢舉過這個項目，管理員會查看。');
    else if(error) setNotice('檢舉送出失敗，請稍後再試。');
    else setNotice('檢舉已送出，謝謝你協助維護友善的討論環境。');
    setReportTarget(null);
  }

  async function toggleLike(id){
    if(likeBusy) return;
    if(!supabase || String(id).startsWith('sample-')) {setLiked(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);return;}
    setLikeBusy(true);
    const alreadyLiked=liked.includes(id);
    const result=alreadyLiked
      ? await supabase.from('post_likes').delete().eq('post_id',id).eq('user_id',session.user.id)
      : await supabase.from('post_likes').insert({post_id:id,user_id:session.user.id});
    setLikeBusy(false);
    if(result.error){setNotice(result.error.code==='23505'?'你已經對這篇貼文按過喜歡了。':'更新喜歡狀態失敗，請稍後再試。');if(result.error.code==='23505') await loadLikedPosts(session.user.id);return;}
    setLiked(old=>alreadyLiked?old.filter(x=>x!==id):[...old,id]);
    setPosts(old=>old.map(post=>post.id===id?{...post,likes:Math.max(0,(post.likes||0)+(alreadyLiked?-1:1))}:post));
  }

  function validSchoolEmail(email){
    return /^[^\s@]+@fhsh\.khc\.edu\.tw$/i.test(email.trim());
  }

  function validPassword(password){
    return password.length>=10 && /[A-Za-z]/.test(password) && /\d/.test(password);
  }

  async function registerStudent(e){
    e.preventDefault();
    const email=authEmail.trim().toLowerCase();
    if(!validSchoolEmail(email)){setAuthMessage('目前僅接受 @fhsh.khc.edu.tw 學校信箱。');return;}
    if(!validPassword(authPassword)){setAuthMessage('密碼至少 10 個字元，並須包含英文字母與數字。');return;}
    setAuthBusy(true);setAuthMessage('');
    const {error}=await supabase.auth.signUp({email,password:authPassword,options:{emailRedirectTo:'https://caf-forum-live.vercel.app'}});
    setAuthBusy(false);
    if(error){setAuthMessage(error.message||'註冊失敗，請稍後再試。');return;}
    setAuthMode('verify');
    setAuthMessage('驗證碼已寄出，請查看學校信箱，並在下方輸入六位數驗證碼。');
  }

  async function verifyStudentEmail(e){
    e.preventDefault();
    const email=authEmail.trim().toLowerCase();
    if(!/^\d{6}$/.test(authCode.trim())){setAuthMessage('請輸入六位數驗證碼。');return;}
    setAuthBusy(true);setAuthMessage('');
    const {error}=await supabase.auth.verifyOtp({email,token:authCode.trim(),type:'signup'});
    setAuthBusy(false);
    if(error){setAuthMessage('驗證失敗：'+(error.message||'請確認驗證碼是否正確或已過期。'));return;}
    setAuthMessage('信箱驗證成功，正在進入 CAF…');
    setAuthPassword('');
  }

  async function loginStudent(e){
    e.preventDefault();
    const email=authEmail.trim().toLowerCase();
    if(!validSchoolEmail(email)){setAuthMessage('目前僅接受 @fhsh.khc.edu.tw 學校信箱。');return;}
    setAuthBusy(true);setAuthMessage('');
    const {error}=await supabase.auth.signInWithPassword({email,password:authPassword});
    setAuthBusy(false);
    if(error){setAuthMessage('登入失敗：請確認信箱、密碼，並先完成信箱驗證。');return;}
  }

  async function sendPasswordReset(e){
    e.preventDefault();
    const email=authEmail.trim().toLowerCase();
    if(!validSchoolEmail(email)){setAuthMessage('請輸入已註冊的學校信箱。');return;}
    setAuthBusy(true);setAuthMessage('');
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:'https://caf-forum-live.vercel.app/'});
    setAuthBusy(false);
    setAuthMessage(error?'重設郵件寄送失敗：'+(error.message||'請稍後再試。'):'重設密碼郵件已寄出。請開啟信件中的連結，回到 CAF 設定新密碼。若這是管理員帳號首次設定密碼，也請使用這個流程。');
  }

  async function completePasswordRecovery(e){
    e.preventDefault();
    if(!validPassword(recoveryPassword)){setAuthMessage('密碼至少 10 個字元，並須包含英文字母與數字。');return;}
    if(recoveryPassword!==recoveryConfirm){setAuthMessage('兩次輸入的密碼不一致。');return;}
    setAuthBusy(true);setAuthMessage('');
    const {error}=await supabase.auth.updateUser({password:recoveryPassword});
    setAuthBusy(false);
    if(error){setAuthMessage('密碼更新失敗：'+(error.message||'請重新寄送重設郵件。'));return;}
    setPasswordRecovery(false);setRecoveryPassword('');setRecoveryConfirm('');
    window.history.replaceState({},document.title,window.location.pathname);
    setAuthMessage('密碼已設定完成，之後可使用學校信箱與新密碼登入。');
  }

  async function updateAccountPassword(e){
    e.preventDefault();
    if(!accountCurrentPassword){setPasswordMessage('請先輸入目前密碼。');return;}
    if(!validPassword(accountNewPassword)){setPasswordMessage('新密碼至少 10 個字元，並須包含英文字母與數字。');return;}
    if(accountNewPassword!==accountConfirmPassword){setPasswordMessage('兩次輸入的新密碼不一致。');return;}
    setPasswordBusy(true);setPasswordMessage('');
    const {error:verifyError}=await supabase.auth.signInWithPassword({email:session.user.email,password:accountCurrentPassword});
    if(verifyError){setPasswordBusy(false);setPasswordMessage('目前密碼不正確；若尚未設定過密碼，請先登出後使用「忘記密碼／首次設定密碼」。');return;}
    const {error}=await supabase.auth.updateUser({password:accountNewPassword});
    setPasswordBusy(false);
    if(error){setPasswordMessage('密碼更新失敗：'+(error.message||'請稍後再試。'));return;}
    setAccountCurrentPassword('');setAccountNewPassword('');setAccountConfirmPassword('');
    setPasswordMessage('密碼已更新。下次請使用新密碼登入。');
  }

  async function saveProfile(e){
    e.preventDefault();
    const nickname=profileNickname.trim();
    if(nickname.length<2||nickname.length>20){setProfileMessage('暱稱需為 2 至 20 個字元。');return;}
    setProfileBusy(true);setProfileMessage('');
    const {data,error}=await supabase.from('profiles').update({nickname,avatar_id:profileAvatar,avatar_url:profile?.avatar_url||null,updated_at:new Date().toISOString()}).eq('user_id',session.user.id).select('user_id,nickname,avatar_id,avatar_url,created_at').single();
    setProfileBusy(false);
    if(error){setProfileMessage('儲存失敗，請稍後再試。');return;}
    setProfile(data);setProfileMessage('個人資料已更新。');
  }

  async function uploadProfileAvatar(file){
    if(!file) return;
    const allowedTypes=['image/jpeg','image/png','image/webp'];
    if(!allowedTypes.includes(file.type)){setProfileMessage('目前只支援 JPG、PNG 或 WebP 圖片。');return;}
    if(file.size>2*1024*1024){setProfileMessage('圖片大小不可超過 2 MB。');return;}
    setAvatarUploading(true);setProfileMessage('');
    const extension=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
    const path=session.user.id+'/'+Date.now()+'.'+extension;
    const {data:uploaded,error:uploadError}=await supabase.storage.from('avatars').upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false});
    if(uploadError){setAvatarUploading(false);setProfileMessage('圖片上傳失敗：'+uploadError.message);return;}
    const {data:publicData}=supabase.storage.from('avatars').getPublicUrl(uploaded.path);
    const {data,error}=await supabase.from('profiles').update({avatar_url:publicData.publicUrl,updated_at:new Date().toISOString()}).eq('user_id',session.user.id).select('user_id,nickname,avatar_id,avatar_url,created_at').single();
    setAvatarUploading(false);
    if(error){setProfileMessage('圖片已上傳，但個人資料更新失敗，請稍後重試。');return;}
    setProfile(data);setProfileAvatar(data.avatar_id||'spark');setProfileMessage('自訂頭像已上傳並套用。');
  }

  async function deleteContent(type,id){
    if(!isAdmin || !supabase) return;
    const label=type==='post'?'貼文':'留言';
    const warning=type==='post'?'刪除貼文也會連帶刪除該貼文的所有留言與按讚紀錄。':'此操作會永久刪除這則留言。';
    if(!window.confirm(`確定永久刪除這則${label}嗎？\n\n${warning}\n\n此操作無法復原。`)) return;
    const table=type==='post'?'posts':'post_comments';
    const {data:deleted,error}=await supabase.from(table).delete().eq('id',id).select('id');
    if(error){setNotice('刪除失敗，請確認管理員權限後再試。');return;}
    if(!deleted?.length){setNotice('沒有刪除任何內容，可能是權限不足或內容已不存在。');return;}
    await supabase.from('post_reports').update({status:'resolved'}).eq('target_type',type).eq('target_id',id).eq('status','open');
    if(type==='post'&&activePost?.id===id)setActivePost(null);
    if(type==='comment')setPostComments(old=>old.filter(item=>item.id!==id));
    await writeAdminActivity('永久刪除','內容',label+'（'+String(id).slice(0,8)+'）','管理員永久刪除內容；案件識別碼前 8 碼：'+String(id).slice(0,8)+'。');
    setNotice(`已永久刪除${label}。`);
    await loadAdminData(); await loadPosts(); await loadReviewHistory();
  }

  async function reviewItem(table,id,status){
    const current=(table==='posts'?pendingPosts:pendingComments).find(x=>x.id===id);
    const {error}=await supabase.from(table).update({status}).eq('id',id);
    if(error){setNotice('操作失敗，請確認管理員權限。');return;}
    let historyFailed=false;
    if(current){
      const aiLevel=current.ai_risk_level?Number(current.ai_risk_level):null;
      const decisionMatch=aiLevel===null?null:(status==='rejected'?aiLevel===3:aiLevel!==3);
      const {error:historyError}=await supabase.from('moderation_review_history').insert({content_type:table==='posts'?'post':'comment',content_id:id,ai_risk_level:aiLevel,ai_risk_reason:current.ai_risk_reason||null,final_status:status,decision_match:decisionMatch,reviewer_user_id:session.user.id});
      historyFailed=!!historyError;
    }
    let reportResolveFailed=false;
    if(current && ['reported_hidden','reported_final'].includes(current.status)){
      const {error:reportError}=await supabase.from('post_reports').update({status:'resolved'}).eq('target_type',table==='posts'?'post':'comment').eq('target_id',id).eq('status','open');
      reportResolveFailed=!!reportError;
    }
    await writeAdminActivity(status==='approved'?'審核通過／恢復':'審核退回／下架',table==='posts'?'貼文':'留言',(table==='posts'?'貼文':'留言')+'案件（'+String(id).slice(0,8)+'）','管理員完成內容審核；案件識別碼前 8 碼：'+String(id).slice(0,8)+'。');
    setNotice(historyFailed?'案件已完成審核，但審核歷程寫入失敗，請稍後檢查。':reportResolveFailed?'案件已完成審核，但檢舉結案失敗，請重新整理檢查。':status==='approved'?'已通過審核並記錄審核歷程。':'已退回內容並記錄審核歷程。');
    await loadAdminData(); await loadReviewHistory(); await loadPosts();
  }

  async function addCategory(e){
    e.preventDefault();
    const name=newCategoryName.trim();
    if(!name || name.length>24){setNotice('板塊名稱需為 1 至 24 個字元。');return;}
    const {error}=await supabase.from('post_categories').insert({name,sort_order:categoryRows.length+1,is_active:true});
    if(error){setNotice(error.code==='23505'?'這個板塊名稱已存在。':'新增板塊失敗，請稍後再試。');return;}
    await writeAdminActivity('新增板塊','板塊',name,'管理員新增討論板塊。');
    setNewCategoryName('');setNotice('新板塊已新增。');await loadCategories();
  }

  async function saveCategory(row){
    const name=(row.name||'').trim();
    if(!name || name.length>24){setNotice('板塊名稱需為 1 至 24 個字元。');return;}
    const previousName=row.originalName||categoryRows.find(x=>x.id===row.id)?.originalName||row.name;
    if(!previousName){setNotice('找不到原本的板塊資料，請重新整理。');return;}
    if(name===previousName){setNotice('板塊名稱沒有變更。');return;}
    const {error:postsError}=await supabase.from('posts').update({category:name}).eq('category',previousName);
    if(postsError){setNotice('同步既有貼文分類失敗，板塊名稱未變更。');return;}
    const {error}=await supabase.from('post_categories').update({name}).eq('id',row.id);
    if(error){
      await supabase.from('posts').update({category:previousName}).eq('category',name);
      setNotice(error.code==='23505'?'這個板塊名稱已存在，既有貼文分類已復原。':'儲存板塊失敗，既有貼文分類已嘗試復原。');
      await loadCategories();return;
    }
    if(category===previousName) setCategory(name);
    if(postCategory===previousName) setPostCategory(name);
    await writeAdminActivity('修改板塊名稱','板塊',name+'（'+String(row.id).slice(0,8)+'）','管理員將「'+previousName+'」修改為「'+name+'」，並同步既有貼文分類。');
    setNotice('板塊名稱已更新，既有貼文分類也已同步。');await Promise.all([loadCategories(),loadPosts()]);
  }

  async function moveCategory(row,direction){
    const ordered=categoryRows.filter(x=>x.is_active).sort((a,b)=>a.sort_order-b.sort_order);
    const index=ordered.findIndex(x=>x.id===row.id);
    const target=ordered[index+direction];
    if(index<0 || !target) return;
    const {error:firstError}=await supabase.from('post_categories').update({sort_order:target.sort_order}).eq('id',row.id);
    if(firstError){setNotice('調整板塊順序失敗，請稍後再試。');return;}
    const {error:secondError}=await supabase.from('post_categories').update({sort_order:row.sort_order}).eq('id',target.id);
    if(secondError){setNotice('順序更新未完整完成，請重新整理板塊清單。');await loadCategories();return;}
    await writeAdminActivity('調整板塊順序','板塊',row.name+'（'+String(row.id).slice(0,8)+'）','管理員調整板塊顯示順序。');
    setNotice('板塊順序已更新。');
    await loadCategories();
  }

  async function toggleCategory(row){
    const {error}=await supabase.from('post_categories').update({is_active:!row.is_active}).eq('id',row.id);
    if(error){setNotice('更新板塊狀態失敗。');return;}
    await writeAdminActivity(row.is_active?'停用板塊':'啟用板塊','板塊',row.name+'（'+String(row.id).slice(0,8)+'）','管理員變更板塊啟用狀態。');
    setNotice(row.is_active?'板塊已停用；既有貼文仍會保留。':'板塊已重新啟用。');await loadCategories();
  }

  async function deleteCategory(row){
    if(!window.confirm(`確定要刪除「${row.name}」板塊嗎？只有沒有任何貼文使用的板塊才能刪除。`)) return;
    const {count,error:countError}=await supabase.from('posts').select('id',{count:'exact',head:true}).eq('category',row.name);
    if(countError){setNotice('無法確認板塊是否仍有貼文，請稍後再試。');return;}
    if((count||0)>0){setNotice(`「${row.name}」目前有 ${count} 篇貼文使用，為避免影響既有內容，不能直接刪除；可以先停用板塊。`);return;}
    const {error}=await supabase.from('post_categories').delete().eq('id',row.id);
    if(error){setNotice('刪除板塊失敗，請稍後再試。');return;}
    if(category===row.name) setCategory('全部貼文');
    if(postCategory===row.name) setPostCategory(categoryRows.find(x=>x.id!==row.id&&x.is_active)?.name||'校園日常');
    await writeAdminActivity('刪除板塊','板塊',row.name+'（'+String(row.id).slice(0,8)+'）','管理員刪除未被貼文使用的板塊。');
    setNotice(`「${row.name}」板塊已刪除。`);
    await loadCategories();
  }

  async function processReport(id,status){
    const {error}=await supabase.from('post_reports').update({status}).eq('id',id);
    if(error){setNotice('檢舉處理失敗，請稍後再試。');return;}
    await writeAdminActivity(status==='resolved'?'處理檢舉':'駁回檢舉','檢舉','檢舉 '+String(id).slice(0,8),'管理員更新單筆檢舉狀態；檢舉識別碼前 8 碼：'+String(id).slice(0,8)+'。');
    setNotice(status==='resolved'?'已標記為已處理。':'已將檢舉標記為不成立。');
    await loadAdminData();
  }

  async function processReportGroup(report,status){
    const {error}=await supabase.from('post_reports').update({status}).eq('target_type',report.target_type).eq('target_id',report.target_id).eq('status','open');
    if(error){setNotice('檢舉批次處理失敗，請稍後再試。');return;}
    await writeAdminActivity(status==='resolved'?'批次結案檢舉':'批次駁回檢舉','檢舉',report.target_type+'（'+String(report.target_id).slice(0,8)+'）','管理員批次更新同一內容的檢舉狀態；內容識別碼前 8 碼：'+String(report.target_id).slice(0,8)+'。');
    setNotice(status==='resolved'?'此內容的檢舉已全部結案。':'此內容的檢舉已全部標記為不成立。');
    await loadAdminData();
  }

  async function takeDownReported(report){
    const table=report.target_type==='post'?'posts':'post_comments';
    const {error}=await supabase.from(table).update({status:'rejected'}).eq('id',report.target_id);
    if(error){setNotice('內容下架失敗，請確認管理員權限。');return;}
    const aiLevel=report.ai_risk_level?Number(report.ai_risk_level):null;
    const decisionMatch=aiLevel===null?null:aiLevel===3;
    const {error:historyError}=await supabase.from('moderation_review_history').insert({content_type:report.target_type,content_id:report.target_id,ai_risk_level:aiLevel,ai_risk_reason:report.ai_risk_reason||null,final_status:'rejected',decision_match:decisionMatch,reviewer_user_id:session.user.id});
    const {error:reportError}=await supabase.from('post_reports').update({status:'resolved'}).eq('target_type',report.target_type).eq('target_id',report.target_id).eq('status','open');
    await writeAdminActivity('確認檢舉違規下架',report.target_type,report.target_type+'（'+String(report.target_id).slice(0,8)+'）','管理員確認違規並下架內容；案件識別碼前 8 碼：'+String(report.target_id).slice(0,8)+'。');
    setNotice(historyError?'內容已下架，但審核歷程寫入失敗，請稍後檢查。':reportError?'內容已下架，但檢舉結案失敗，請重新整理檢查。':'內容已確認違規並下架，審核歷程已記錄。');
    await loadAdminData(); await loadReviewHistory(); await loadPosts();
  }

  const openAdmin=()=>{setAdminOpen(true);setAdminMessage('');};
  const isSchoolAccount=validSchoolEmail(session?.user?.email||'') && !!session?.user?.email_confirmed_at;
  if(passwordRecovery) return <div className="auth-screen"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">c<span>.</span></span><span>caf<span className="brand-sub"> / CAMPUS AFTER FIVE</span></span></div><h1>設定新密碼</h1><p className="auth-lead">請設定至少 10 個字元，並包含英文字母與數字的新密碼。</p><form onSubmit={completePasswordRecovery}><label className="field-label">新密碼</label><input className="text-field" type="password" autoComplete="new-password" minLength={10} value={recoveryPassword} onChange={e=>setRecoveryPassword(e.target.value)} required/><label className="field-label">再次輸入新密碼</label><input className="text-field" type="password" autoComplete="new-password" minLength={10} value={recoveryConfirm} onChange={e=>setRecoveryConfirm(e.target.value)} required/><button className="write-btn auth-submit" disabled={authBusy||!recoveryPassword||!recoveryConfirm}>{authBusy?'更新中…':'確認並設定密碼'}</button></form>{authMessage&&<p className="auth-message" role="status">{authMessage}</p>}</section></div>;
  if(window.location.pathname.replace(/\\/$/,'')==='/guidelines') return <div className="guidelines-page-shell">
    <header className="topbar"><div className="topbar-inner">
      <a className="brand" href="/"><span className="brand-mark">c<span>.</span></span><span>caf<span className="brand-sub"> / CAMPUS AFTER FIVE</span></span></a>
      <a className="guidelines-back-link" href="/">← 返回首頁</a>
    </div></header>
    <main className="guidelines-page-main">
      <div className="guidelines-page-intro"><span className="eyebrow">CAF COMMUNITY STANDARD</span><h1><ShieldCheck size={23}/> 社群使用守則</h1><p>讓每位同學都能安心交流。匿名是保護，不是傷害他人的理由。</p></div>
      <section className="guidelines-section" id="guidelines">
          <div className="guidelines-heading"><div><span className="eyebrow">CAF COMMUNITY STANDARD</span><h2><ShieldCheck size={20}/> 社群使用守則</h2><p>讓每位同學都能安心交流。匿名是保護，不是傷害他人的理由。</p></div><span className="guidelines-version">會員使用須知</span></div>
          <details className="guidelines-details" id="guidelines-details" open>
            <summary>閱讀完整使用守則 <ChevronDown size={16}/></summary>
            <div className="guidelines-content">
              <section><h3>一、使用資格與基本原則</h3><ul><li>CAF 僅供完成學校信箱驗證的會員使用，請勿冒用他人帳號或協助未授權者使用。</li><li>請以尊重、理性、友善為原則交流；不同意見可以討論，但不得以羞辱或攻擊他人代替論述。</li><li>匿名顯示不代表可以免除責任。管理系統會依平台規則處理違規內容與帳號。</li></ul></section>
              <section><h3>二、禁止公開個人資料</h3><ul><li>不得張貼自己或他人的姓名、電話、電子郵件、住址、班級座號、學號、社群帳號、即時位置等可識別資訊。</li><li>不得未經同意公開他人照片、對話截圖、帳號畫面或其他可能辨識身分的資料。</li><li>即使沒有直接寫出姓名，也不得透過班級、外貌、事件細節等組合資訊刻意指認特定同學。</li></ul></section>
              <section><h3>三、禁止的內容與行為</h3><ul><li>禁止霸凌、騷擾、歧視、威脅、羞辱、煽動排擠或持續針對特定個人。</li><li>禁止散播未經證實的指控、惡意造謠、冒充他人或刻意誤導會員。</li><li>禁止發布違法內容、詐騙連結、惡意程式、垃圾訊息、未經允許的廣告或洗版內容。</li><li>禁止發布露骨色情、性剝削、鼓吹危險行為或其他不適合校園社群的內容。</li><li>不得利用匿名機制進行報復、威脅、操縱檢舉或干擾平台運作。</li></ul></section>
              <section><h3>四、貼文與留言規範</h3><ul><li>請選擇適合的板塊，標題與內文應清楚且與主題相關。</li><li>發文前請確認內容不含個資、侵害他人權益的資料或未經授權的私人內容。</li><li>留言應針對議題交流，不得洗版、重複張貼或以大量無關內容干擾討論。</li><li>轉載他人作品或資料時，應尊重著作權並適當標示來源；不得冒稱為自己的創作。</li></ul></section>
              <section><h3>五、檢舉與內容審核</h3><ul><li>遇到疑似違規內容，可使用檢舉功能並選擇合理原因；不得捏造理由或濫用檢舉功能攻擊他人。</li><li>每位會員對同一內容僅能檢舉一次。達到五位不同會員檢舉時，系統會依規則暫時隱藏內容，並不代表已經判定違規。</li><li>AI 僅協助管理員辨識風險與安排審核優先順序，AI 評分不是違規定論，也不會單獨作為會員違規計次依據。</li><li>內容是否違規及是否處分，以管理員確認與平台紀錄為準。管理員可依情況核准、退回、隱藏或移除內容。</li></ul></section>
              <section><h3>六、違規處分方式</h3><p>只有經管理員確認並記錄的違規才會累計；單純被檢舉或 AI 評為高風險，不會直接計次。累計處分如下：</p><ol><li>第 1 次：警告。</li><li>第 2 次：暫停使用 24 小時。</li><li>第 3 次：暫停使用 7 天。</li><li>第 4 次：暫停使用 30 天。</li><li>第 5 次：永久停權，並由管理員再次確認。</li></ol><p>管理員會依違規紀錄執行處分；若帳號遭暫停，請依畫面顯示的原因與期限為準。</p></section>
              <section><h3>七、帳號與隱私安全</h3><ul><li>請妥善保管登入密碼，不要與他人共用帳號或將驗證碼交給他人。</li><li>公開討論以會員暱稱呈現，平台不會在一般貼文與留言中公開顯示學校信箱。</li><li>請勿在貼文、留言或頭像中放入足以辨識自己或他人的資料。</li><li>如發現帳號異常或隱私疑慮，請停止分享相關資訊並透過平台管理管道反映。</li></ul></section>
              <section><h3>八、守則適用與更新</h3><ul><li>使用 CAF、發文、留言或檢舉，即表示同意遵守本守則及平台功能規範。</li><li>平台得依實際管理需要更新守則；請以網站目前公布的版本為準。</li><li>若內容未被本守則逐項列出，管理員仍可依是否侵害他人權益、破壞社群安全或妨礙平台運作進行判斷。</li></ul></section>
              <p className="guidelines-reminder">發文前停一下：有沒有個資？有沒有針對特定同學？內容是否有根據？如果不適合當面對同學說，就先不要匿名發布。</p>
            </div>
          </details>
        </section>
    </main>
  </div>;
  if(!supabase) return <div className="auth-screen"><section className="auth-card"><div className="brand-mark">c<span>.</span></div><h1>登入服務暫時無法使用</h1><p className="auth-lead">CAF 尚未連上登入服務，因此目前不會顯示任何論壇內容。請稍後再試或聯絡網站維護者。</p></section></div>;
  if(!authReady) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">c<span>.</span></div><h1>正在確認登入狀態…</h1></div></div>;
  if(!session || !isSchoolAccount) return <div className="auth-screen"><section className="auth-card">
    <div className="brand auth-brand"><span className="brand-mark">c<span>.</span></span><span>caf<span className="brand-sub"> / CAMPUS AFTER FIVE</span></span></div>
    <span className="eyebrow">A PRIVATE CAMPUS COMMUNITY</span><h1>歡迎來到 CAF</h1>
    <p className="auth-lead">這是校園限定的匿名論壇。請使用已驗證的學校信箱登入，登入後才能查看論壇內容。</p>
    {authMode==='forgot'?<form onSubmit={sendPasswordReset}><label className="field-label">學校信箱</label><input className="text-field" type="email" autoComplete="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="name@fhsh.khc.edu.tw" required/><button className="write-btn auth-submit" disabled={authBusy||!authEmail.trim()}>{authBusy?'寄送中…':'寄送密碼設定郵件'}</button><button type="button" className="auth-text-btn" onClick={()=>{setAuthMode('login');setAuthMessage('');}}>返回登入</button></form>:authMode==='verify'?<form onSubmit={verifyStudentEmail}>
      <label className="field-label">學校信箱</label><input className="text-field" type="email" value={authEmail} readOnly/>
      <label className="field-label">六位數驗證碼</label><input className="text-field" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={authCode} onChange={e=>setAuthCode(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="輸入郵件中的驗證碼" required/>
      <button className="write-btn auth-submit" disabled={authBusy||authCode.length!==6}>{authBusy?'驗證中…':'驗證信箱並進入'}</button>
      <button type="button" className="auth-text-btn" onClick={()=>{setAuthMode('register');setAuthMessage('');}}>返回註冊</button>
    </form>:<form onSubmit={authMode==='register'?registerStudent:loginStudent}>
      <div className="auth-switch"><button type="button" className={authMode==='login'?'active':''} onClick={()=>{setAuthMode('login');setAuthMessage('');}}>登入</button><button type="button" className={authMode==='register'?'active':''} onClick={()=>{setAuthMode('register');setAuthMessage('');}}>學生註冊</button></div>
      <label className="field-label">學校信箱</label><input className="text-field" type="email" autoComplete="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="name@fhsh.khc.edu.tw" required/>
      <label className="field-label">密碼</label><input className="text-field" type="password" autoComplete={authMode==='register'?'new-password':'current-password'} minLength={authMode==='register'?10:1} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder={authMode==='register'?'至少 10 個字元，含英文字母與數字':'輸入密碼'} required/>
      <button className="write-btn auth-submit" disabled={authBusy||!authEmail.trim()||!authPassword}>{authBusy?'處理中…':authMode==='register'?'寄送驗證碼':'登入 CAF'}</button>
      {authMode==='login'&&<><button type="button" className="auth-text-btn" disabled={authBusy} onClick={()=>{setAuthMode('forgot');setAuthMessage('');}}>忘記密碼／首次設定密碼</button></>}
    </form>}
    {authMessage&&<p className="auth-message" role="status">{authMessage}</p>}
    <p className="auth-foot">登入後仍以匿名方式參與討論。管理員權限由系統名單決定。</p>
  </section></div>;

  return <div className="app-shell">
    <header className="topbar"><div className="topbar-inner">
      <a className="brand" href="#"><span className="brand-mark">c<span>.</span></span><span>caf<span className="brand-sub"> / CAMPUS AFTER FIVE</span></span></a>
      <nav className={mobileNav?'nav-links open':'nav-links'}>{['探索','熱門話題','使用守則'].map((x,i)=><a key={x} href={i===2?'/guidelines':'#feed'} onClick={()=>setMobileNav(false)}>{x}</a>)}</nav>
      <div className="top-actions"><span className="anon-pill"><span className="online-dot"/> 匿名模式</span><button className="mobile-menu" onClick={()=>setMobileNav(!mobileNav)} aria-label="開啟選單"><Menu size={20}/></button>{isAdmin&&<button className="admin-open-btn" onClick={openAdmin}><LockKeyhole size={15}/> 管理工作台</button>}<button className="admin-open-btn" onClick={()=>setAccountOpen(true)}><UserRound size={15}/> 帳號設定</button><button className="admin-open-btn" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> 登出</button><button className="write-btn" onClick={()=>setComposer(true)}><Plus size={17}/> 發佈貼文</button></div>
    </div></header>
    <main className="layout">
      <aside className="sidebar">
        <div className="side-label">你的校園廣場</div>
        <button className={'side-link '+(category==='全部貼文'?'active':'')} onClick={()=>setCategory('全部貼文')}><Sparkles size={17}/> 全部貼文</button>
        <button className="side-link" onClick={()=>setSort('熱門')}><Flame size={17}/> 熱門話題</button>
        <div className="side-label category-label">探索分類</div>
        {categories.slice(1).map((c,i)=><button key={c} className={'side-link '+(category===c?'active':'')} onClick={()=>setCategory(c)}><span className={'category-dot dot-'+i}/>{c}</button>)}
        <div className="sidebar-note"><ShieldCheck size={18}/><strong>讓這裡保持友善</strong><p>不公開個資、不針對個人、不散播未經證實的消息。匿名不代表可以傷害別人。</p><a href="/guidelines">閱讀完整使用守則 ↗</a></div>
        <div className="side-footer">MADE FOR CAMPUS, WITH CARE.</div>
      </aside>
      <section className="feed" id="feed">
        <div className="welcome"><div><div className="eyebrow"><span/> YOUR CAMPUS, YOUR VOICE</div><h1>校園大小事，<em>放心聊。</em></h1><p>一個不必透露身分，也能自在交流的地方。</p></div><div className="welcome-art"><div className="art-circle"><Coffee size={36}/></div><span className="art-spark">✳</span><span className="art-star">✦</span></div></div>
        <div className="feed-toolbar"><div className="feed-heading"><h2>校園廣場</h2><span className="post-count">顯示 {visible.length} 篇 · 已載入 {posts.length} 篇</span></div><div className="toolbar-controls"><label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜尋標題或內文…" aria-label="搜尋貼文標題或內文"/>{query&&<button type="button" className="search-clear" aria-label="清除搜尋" onClick={()=>setQuery('')}><X size={13}/></button>}</label><div className="sort-switch"><button className={sort==='最新'?'selected':''} onClick={()=>setSort('最新')}><Clock3 size={14}/> 最新</button><button className={sort==='熱門'?'selected':''} onClick={()=>setSort('熱門')}><Flame size={14}/> 熱門</button></div></div></div>
        <div className="category-chips">{categories.map(c=><button key={c} className={category===c?'chip active':'chip'} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        {!supabase && <div className="preview-banner"><Info size={16}/><span>目前為預覽模式：貼文展示為範例資料，資料庫連線完成後才會開放正式互動。</span></div>}
        <div className="post-list">{visible.map((p,i)=><article className="post-card" key={p.id}>
          <div className="post-top"><span className="post-category"><Hash size={12}/>{p.category}</span><span className="post-time">{prettyTime(p.created_at)}</span></div>
          <h3>{p.title}</h3><p className="post-body">{p.body}</p>
          <div className="post-bottom"><div className="author"><AuthorAvatar url={p.author_avatar_url} id={p.author_avatar_id}/><span>{p.author||'匿名同學'}</span></div><div className="post-actions">
            <button className={liked.includes(p.id)?'liked':''} onClick={()=>toggleLike(p.id)} disabled={likeBusy}><Heart size={16} fill={liked.includes(p.id)?'currentColor':'none'}/>{p.likes||0}</button>
            <button onClick={()=>setActivePost(p)}><MessageCircle size={16}/>{p.comments||0}</button>
            {!String(p.id).startsWith('sample-')&&<button aria-label="檢舉貼文" title="檢舉貼文" onClick={()=>{setReportTarget({type:'post',id:p.id});setReportReason(reportReasons[0]);}}><Flag size={15}/></button>}
            {isAdmin&&!String(p.id).startsWith('sample-')&&<button className="reject-btn" aria-label="管理員刪除貼文" title="管理員刪除貼文" onClick={()=>deleteContent('post',p.id)}><X size={15}/>刪除</button>}
          </div></div>
        </article>)}
        {visible.length===0&&<div className="empty-state"><Search size={26}/><strong>{query.trim()||category!=='全部貼文'?'沒有找到符合的貼文':'目前還沒有公開貼文'}</strong><span>{query.trim()||category!=='全部貼文'?'試試其他關鍵字或分類吧。':'成為第一個分享校園日常的人吧！'}</span>{(query||category!=='全部貼文')&&<button className="empty-reset-btn" onClick={()=>{setQuery('');setCategory('全部貼文');}}>清除搜尋與分類</button>}</div>}{hasMorePosts&&<button className="load-more-btn" onClick={loadMorePosts} disabled={postsLoading}>{postsLoading?'載入中…':'載入更多貼文'}</button>}</div>
        <footer className="feed-footer">CAF © 2026 <span>讓每個聲音，都有安心的角落。</span></footer>
      </section>
      <aside className="right-rail"><div className="rail-card prompt-card"><div className="rail-icon"><Sparkles size={18}/></div><span className="rail-kicker">A LITTLE PROMPT</span><h3>今天有什麼<br/>想分享的？</h3><p>一個問題、一件小事，或只是想找人聊聊。</p><button onClick={()=>setComposer(true)}>寫下第一篇貼文 <Plus size={15}/></button></div><div className="rail-card trend-card"><div className="rail-title"><Flame size={16}/> 大家在聊</div>{['期中考生存指南','社團博覽會','午餐吃什麼','圖書館自習團'].map((t,i)=><button key={t} onClick={()=>setQuery(t)}><span>0{i+1}</span>{t}<ChevronDown size={13}/></button>)}</div><div className="rail-quote">“<br/>這裡沒有標準答案，<br/>只有願意分享的你。<div>— CAF COMMUNITY</div></div></aside>
    </main>

    {accountOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAccountOpen(false)}}><section className="composer account-modal">
      <div className="modal-head"><div><span className="eyebrow">YOUR CAF ACCOUNT</span><h2>帳號設定</h2></div><button type="button" className="close-btn" onClick={()=>setAccountOpen(false)}><X size={20}/></button></div>
      <div className="account-info"><div><span>學校信箱</span><strong>{session.user.email}</strong></div><div><span>信箱狀態</span><strong>已驗證</strong></div><div><span>帳號身分</span><strong>{isAdmin?'管理員':'一般會員'}</strong></div></div>
      <form onSubmit={saveProfile}>
        <label className="field-label">公開暱稱</label><input className="text-field" maxLength={20} minLength={2} value={profileNickname} onChange={e=>setProfileNickname(e.target.value)} placeholder="輸入 2 至 20 個字元" required/>
        <label className="field-label">選擇頭像</label>{profile?.avatar_url?<div className="custom-avatar-preview"><img src={profile.avatar_url} alt="目前自訂頭像"/></div>:null}<div className="avatar-picker">{avatarChoices.map(a=><button type="button" key={a.id} className={!profile?.avatar_url&&profileAvatar===a.id?'selected':''} onClick={()=>{setProfileAvatar(a.id);if(profile?.avatar_url)setProfile({...profile,avatar_url:null});}} aria-label={a.label} aria-pressed={!profile?.avatar_url&&profileAvatar===a.id}><span className="avatar-swatch" style={{backgroundColor:a.color}}/><small>{a.label}</small></button>)}</div><label className="field-label avatar-upload-label">或自行上傳圖片</label><input className="avatar-file-input" type="file" accept="image/jpeg,image/png,image/webp" disabled={avatarUploading} onChange={e=>{uploadProfileAvatar(e.target.files?.[0]);e.target.value='';}}/><p className="account-note">支援 JPG、PNG、WebP，檔案上限 2 MB。上傳後會立即套用。</p>
        <p className="account-note">暱稱與純色頭像會作為論壇上的公開識別；學校信箱不會公開顯示。</p>
        {profileMessage&&<p className="profile-message" role="status">{profileMessage}</p>}
        <div className="modal-actions"><span>{profileNickname.trim().length}/20</span><button className="write-btn" disabled={profileBusy||!profile}><CheckCircle2 size={15}/>{profileBusy?'儲存中…':'儲存設定'}</button></div>
      </form>
      {myModerationActions.length>0&&<div className="password-settings"><div className="password-settings-heading"><strong>社群守則處理紀錄</strong><span>只有你與管理員能查看</span></div>{myModerationActions.map(item=><article className="review-history-item" key={item.id}><div className="review-history-top"><strong>{item.action==='warning'?'違規警告':item.action==='temporary_suspension'?'暫時停權':item.action==='permanent_ban'?'永久停權':'解除停權'}</strong><time>{new Date(item.created_at).toLocaleString('zh-TW')}</time></div><p>{item.reason}</p>{item.duration_hours&&<small>處分期間：{item.duration_hours} 小時</small>}</article>)}</div>}
      <div className="password-settings"><div className="password-settings-heading"><strong>帳號密碼</strong><span>更改目前登入帳號的密碼</span></div><form onSubmit={updateAccountPassword}><label className="field-label">目前密碼</label><input className="text-field" type="password" autoComplete="current-password" value={accountCurrentPassword} onChange={e=>setAccountCurrentPassword(e.target.value)} required/><label className="field-label">新密碼</label><input className="text-field" type="password" autoComplete="new-password" minLength={10} value={accountNewPassword} onChange={e=>setAccountNewPassword(e.target.value)} required/><label className="field-label">再次輸入新密碼</label><input className="text-field" type="password" autoComplete="new-password" minLength={10} value={accountConfirmPassword} onChange={e=>setAccountConfirmPassword(e.target.value)} required/><p className="account-note">至少 10 個字元，並包含英文字母與數字。請勿重複使用其他網站的密碼。</p>{passwordMessage&&<p className="profile-message" role="status">{passwordMessage}</p>}<button className="write-btn auth-submit" disabled={passwordBusy||!accountCurrentPassword||!accountNewPassword||!accountConfirmPassword}>{passwordBusy?'更新中…':'更新密碼'}</button></form></div>
    </section></div>}

    {notice&&<div className="toast" role="status"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="關閉"><X size={16}/></button></div>}

    {composer&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setComposer(false)}}><form className="composer" onSubmit={publish}>
      <div className="modal-head"><div><span className="eyebrow">SHARE WITH CAMPUS</span><h2>發佈匿名貼文</h2></div><button type="button" className="close-btn" onClick={()=>setComposer(false)}><X size={20}/></button></div>
      <label className="field-label">選擇發文板塊</label><select aria-label="選擇發文板塊" value={postCategory} onChange={e=>setPostCategory(e.target.value)}>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select>
      <label className="field-label">標題</label><input className="text-field" maxLength={90} value={title} onChange={e=>setTitle(e.target.value)} placeholder="用一句話開啟話題…" required/>
      <label className="field-label">想說些什麼？</label><textarea maxLength={1200} value={body} onChange={e=>setBody(e.target.value)} placeholder="分享你的想法，記得友善交流喔。" required/>
      <div className="privacy-hint"><ShieldCheck size={16}/> 以匿名方式發佈。請勿填寫姓名、電話、班級或其他可識別個人的資訊。</div>
      <div className="modal-actions"><span>{body.length}/1200</span><button className="write-btn" disabled={busy||!title.trim()||!body.trim()}><Send size={15}/>{busy?'送出中…':'送出貼文'}</button></div>
    </form></div>}

    {activePost&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setActivePost(null)}}><section className="composer discussion-modal">
      <div className="modal-head"><div><span className="eyebrow">CAMPUS DISCUSSION</span><h2>留言討論</h2></div><button type="button" className="close-btn" onClick={()=>setActivePost(null)}><X size={20}/></button></div>
      <div className="discussion-original"><span className="post-category">{activePost.category}</span><h3>{activePost.title}</h3><p>{activePost.body}</p></div>
      <div className="comment-heading"><strong>留言</strong><span>{postComments.length} 則已公開</span></div>
      <div className="comment-list">{postComments.length===0?<div className="comment-empty">還沒有公開留言，來開啟友善的討論吧。</div>:postComments.map(c=><div className="comment-item" key={c.id}><div className="comment-author"><AuthorAvatar url={c.author_avatar_url} id={c.author_avatar_id}/><strong>{c.author||'匿名同學'}</strong><span>{prettyTime(c.created_at)}</span></div><p>{c.body}</p><button onClick={()=>setReportTarget({type:'comment',id:c.id})}><Flag size={13}/> 檢舉</button>{isAdmin&&<button className="reject-btn" onClick={()=>deleteContent('comment',c.id)}><X size={13}/> 刪除</button>}</div>)}</div>
      {String(activePost.id).startsWith('sample-')?<div className="comment-empty">這是展示貼文，留言功能會在正式貼文中開放。</div>:<form className="comment-form" onSubmit={submitComment}><textarea value={commentBody} maxLength={600} onChange={e=>setCommentBody(e.target.value)} placeholder="保持尊重，分享你的想法…" required/><div><span>{commentBody.length}/600 · 留言送出後會先經過審核</span><button className="write-btn" disabled={busy||!commentBody.trim()}><Send size={14}/> 送出留言</button></div></form>}
    </section></div>}

    {reportTarget&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setReportTarget(null)}}><form className="composer report-modal" onSubmit={submitReport}>
      <div className="modal-head"><div><span className="eyebrow">HELP KEEP CAF SAFE</span><h2>檢舉內容</h2></div><button type="button" className="close-btn" onClick={()=>setReportTarget(null)}><X size={20}/></button></div>
      <p className="report-intro">請選擇最符合的原因。檢舉內容只會提供管理員查看，不會公開顯示。</p>
      <label className="field-label">檢舉原因</label><select value={reportReason} onChange={e=>setReportReason(e.target.value)}>{reportReasons.map(r=><option key={r}>{r}</option>)}</select>
      <div className="modal-actions"><span>請勿濫用檢舉功能</span><button className="write-btn" disabled={busy}><Flag size={14}/> 送出檢舉</button></div>
    </form></div>}


    {memberRestriction?.active&&<div className="modal-backdrop"><section className="composer admin-modal">
      <div className="modal-head"><div><span className="eyebrow">CAF ACCOUNT STATUS</span><h2>目前無法使用論壇</h2></div></div>
      <p>你的 CAF 帳號目前受到管理限制。原因：{memberRestriction.reason}</p>
      {memberRestriction.ends_at?<p>限制期限至：{new Date(memberRestriction.ends_at).toLocaleString('zh-TW')}</p>:<p>此帳號目前為永久停權狀態。</p>}
      <p>如認為處理有誤，請透過網站管理員提出複核。</p>
      <div className="modal-actions"><button className="write-btn" onClick={()=>supabase.auth.signOut()}><LogOut size={14}/> 登出</button></div>
    </section></div>}

    {adminOpen&&<div className="modal-backdrop admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAdminOpen(false)}}><section className="composer admin-modal admin-workspace">
      <div className="modal-head"><div><span className="eyebrow">CAF MODERATION</span><h2>管理員工作台</h2></div><button type="button" className="close-btn" onClick={()=>setAdminOpen(false)}><X size={20}/></button></div>
      {!isAdmin?<div className="admin-setup"><div className="admin-wait-icon"><LockKeyhole size={22}/></div><h3>帳號已登入，等待管理員授權</h3><p>為了避免任何訪客自行取得管理權限，這個帳號需要由系統正式加入管理員名單。請複製下方帳號識別碼傳給網站維護者完成授權。</p><div className="uid-box"><code>{session.user.id}</code><button onClick={()=>{navigator.clipboard?.writeText(session.user.id);setAdminMessage('已複製帳號識別碼。')}}><Copy size={14}/> 複製</button></div>{adminMessage&&<p className="admin-message">{adminMessage}</p>}<button className="secondary-action" onClick={()=>supabase.auth.signOut()}><LogOut size={14}/> 登出帳號</button></div>
      :<><div className="admin-status"><span><CheckCircle2 size={15}/> 管理員已驗證</span><button onClick={()=>supabase.auth.signOut()}><LogOut size={14}/> 登出</button></div><section className="moderation-dashboard" aria-label="審核統計"><div className="dashboard-heading"><div><h3>審核概況</h3><p>依目前載入的待審案件統計，重新整理可更新數據。</p></div><span className="dashboard-total">{moderationStats.total} 件待審</span></div><div className="dashboard-cards"><div className="dashboard-stat"><span>AI 高風險</span><strong className="stat-high">{moderationStats.high}</strong><small>優先檢查</small></div><div className="dashboard-stat"><span>AI 中風險</span><strong className="stat-medium">{moderationStats.medium}</strong><small>需要留意</small></div><div className="dashboard-stat"><span>AI 低風險</span><strong className="stat-low">{moderationStats.low}</strong><small>一般審核</small></div><div className="dashboard-stat"><span>尚未評分</span><strong>{moderationStats.unrated}</strong><small>待 AI 評估</small></div></div><div className="dashboard-foot"><span>已評分 {moderationStats.reviewed} 件</span><span>多人檢舉暫時隱藏／複審 {moderationStats.reported} 件</span></div><div className="dashboard-bar" aria-label="風險案件分布"><span className="bar-high" style={{width:moderationStats.total?(moderationStats.high/moderationStats.total*100)+'%':'0%'}}/><span className="bar-medium" style={{width:moderationStats.total?(moderationStats.medium/moderationStats.total*100)+'%':'0%'}}/><span className="bar-low" style={{width:moderationStats.total?(moderationStats.low/moderationStats.total*100)+'%':'0%'}}/><span className="bar-unrated" style={{width:moderationStats.total?(moderationStats.unrated/moderationStats.total*100)+'%':'0%'}}/></div><p className="dashboard-note">目前統計範圍為系統載入的待審貼文與留言（各最多 150 件），不代表歷史全部案件。</p></section><div className="admin-tabs"><button className={adminTab==='posts'?'active':''} onClick={()=>setAdminTab('posts')}>待審貼文 <b>{pendingPosts.length}</b></button><button className={adminTab==='comments'?'active':''} onClick={()=>setAdminTab('comments')}>待審留言 <b>{pendingComments.length}</b></button><button className={adminTab==='reports'?'active':''} onClick={()=>setAdminTab('reports')}>檢舉案件 <b>{openReports.length}</b></button><button className={adminTab==='history'?'active':''} onClick={()=>{setAdminTab('history');loadReviewHistory();}}>審核歷程</button><button className={adminTab==='categories'?'active':''} onClick={()=>{setAdminTab('categories');loadCategories();}}>板塊管理</button><button className={adminTab==='members'?'active':''} onClick={()=>setAdminTab('members')}>會員管理</button><button className={adminTab==='activity'?'active':''} onClick={()=>setAdminTab('activity')}>操作紀錄</button></div><div className="admin-toolbar"><span>{activityLogWarning?'注意：至少一筆管理操作紀錄寫入失敗，請檢查「操作紀錄」並重新整理。':'請確認內容不含霸凌、個資或不當資訊。'}</span><div className="admin-toolbar-actions">{['posts','comments','reports'].includes(adminTab)&&<label className="risk-filter">AI 評分篩選<select value={adminRiskFilter} onChange={e=>setAdminRiskFilter(e.target.value)}><option value="all">全部等級</option><option value="3">3 級｜高風險</option><option value="2">2 級｜中風險</option><option value="1">1 級｜低風險</option><option value="unrated">尚未評分</option></select></label>}<button onClick={adminTab==='activity'?loadActivityLogs:loadAdminData}><RefreshCw size={13}/> 重新整理</button></div></div><div className="admin-queue">
        {adminLoading&&<div className="queue-empty">載入中…</div>}
        {!adminLoading&&adminTab==='posts'&&(filteredPendingPosts.length===0?<div className="queue-empty">目前沒有符合篩選條件的待審貼文。</div>:filteredPendingPosts.map(p=><div className={`queue-item risk-card risk-${p.ai_risk_level||'unrated'}`} key={p.id}><span className="queue-category">{p.category} · {p.status==='reported_hidden'?'多人檢舉暫時隱藏':p.status==='reported_final'?'達重新審核上限':'首次審核'}</span><h3>{p.title}</h3><p>{p.body}</p><div className={`risk-result risk-${p.ai_risk_level||'unrated'}`}><strong>{p.ai_risk_level?`AI ${p.ai_risk_level} 級｜${p.ai_risk_level===3?'高風險':p.ai_risk_level===2?'中風險':'低風險'}`:'AI 尚未評分'}</strong><span>{p.ai_risk_reason||'AI 模型尚未連線'}</span></div><p className="moderation-meta">檢舉 {p.report_count||0} 次 · 再審 {p.report_review_rounds||0}/2</p><div className="queue-actions"><button className="approve-btn" onClick={()=>reviewItem('posts',p.id,'approved')}><CheckCircle2 size={14}/> 通過／恢復</button><button className="reject-btn" onClick={()=>reviewItem('posts',p.id,'rejected')}><X size={14}/> 退回／下架</button><button className="reject-btn" onClick={()=>deleteContent('post',p.id)}><X size={14}/> 永久刪除</button></div></div>))}
        {!adminLoading&&adminTab==='comments'&&(filteredPendingComments.length===0?<div className="queue-empty">目前沒有符合篩選條件的待審留言。</div>:filteredPendingComments.map(c=><div className={`queue-item risk-card risk-${c.ai_risk_level||'unrated'}`} key={c.id}><span className="queue-category">留言 · {c.posts?.title||'原貼文'} · {c.status==='reported_hidden'?'多人檢舉暫時隱藏':c.status==='reported_final'?'達重新審核上限':'首次審核'}</span><p>{c.body}</p><div className={`risk-result risk-${c.ai_risk_level||'unrated'}`}><strong>{c.ai_risk_level?`AI ${c.ai_risk_level} 級｜${c.ai_risk_level===3?'高風險':c.ai_risk_level===2?'中風險':'低風險'}`:'AI 尚未評分'}</strong><span>{c.ai_risk_reason||'AI 模型尚未連線'}</span></div><p className="moderation-meta">檢舉 {c.report_count||0} 次 · 再審 {c.report_review_rounds||0}/2</p><div className="queue-actions"><button className="approve-btn" onClick={()=>reviewItem('post_comments',c.id,'approved')}><CheckCircle2 size={14}/> 通過／恢復</button><button className="reject-btn" onClick={()=>reviewItem('post_comments',c.id,'rejected')}><X size={14}/> 退回／下架</button><button className="reject-btn" onClick={()=>deleteContent('comment',c.id)}><X size={14}/> 永久刪除</button></div></div>))}

        {!adminLoading&&adminTab==='members'&&<div className="member-admin">
          <div className="dashboard-note">只列出會員暱稱，不顯示信箱。違規次數只計入管理員已確認並記錄的處分；檢舉與 AI 評分不會自動計次。</div>
          <div className="member-management-summary"><div><strong>{memberProfiles.length}</strong><span>會員總數</span></div><div><strong>{memberProfiles.filter(m=>{const r=memberRestrictions.find(x=>x.user_id===m.user_id);return r&&new Date(r.starts_at)<=new Date()&&(!r.ends_at||new Date(r.ends_at)>new Date());}).length}</strong><span>目前受限制</span></div><div><strong>{memberProfiles.filter(m=>memberActions.some(a=>a.target_user_id===m.user_id&&['warning','temporary_suspension','permanent_ban'].includes(a.action))).length}</strong><span>曾有確認違規</span></div></div>
          <div className="member-management-controls"><label className="member-search"><Search size={15}/><input value={memberSearch} onChange={e=>setMemberSearch(e.target.value)} placeholder="搜尋會員暱稱…" aria-label="搜尋會員暱稱"/>{memberSearch&&<button type="button" onClick={()=>setMemberSearch('')} aria-label="清除搜尋"><X size={13}/></button>}</label><label className="member-status-filter"><span>帳號狀態</span><select value={memberStatusFilter} onChange={e=>setMemberStatusFilter(e.target.value)}><option value="all">全部會員</option><option value="normal">正常</option><option value="warning">曾有違規紀錄</option><option value="suspended">暫時停權中</option><option value="permanent">永久停權</option><option value="expired">停權已到期</option></select></label><span className="member-result-count">顯示 {filteredMemberProfiles.length} / {memberProfiles.length} 位</span></div>
          {filteredMemberProfiles.length===0?<div className="queue-empty">{memberProfiles.length===0?'目前沒有可管理的會員資料。':'沒有符合搜尋或篩選條件的會員。'}</div>:filteredMemberProfiles.map(member=>{
            const actions=memberActions.filter(a=>a.target_user_id===member.user_id);
            const violations=actions.filter(a=>['warning','temporary_suspension','permanent_ban'].includes(a.action));
            const restriction=memberRestrictions.find(r=>r.user_id===member.user_id);
            const restrictionActive=restriction&&new Date(restriction.starts_at)<=new Date()&&(!restriction.ends_at||new Date(restriction.ends_at)>new Date());
            const latest=actions[0];
            const actionName=a=>a.action==='warning'?'警告':a.action==='temporary_suspension'?'暫時停權':a.action==='permanent_ban'?'永久停權':'解除停權';
            return <article className="queue-item" key={member.user_id}>
              <div className="review-history-top"><strong>{member.nickname||'匿名同學'}</strong><time>加入於 {new Date(member.created_at).toLocaleDateString('zh-TW')}</time></div>
              <p className="moderation-meta">已確認違規：{violations.length} 次 · {restrictionActive?(restriction.restriction_type==='permanent'?'永久停權中':'暫時停權中'):restriction?'停權已到期':'目前無停權'}</p>
              {latest&&<p className="moderation-meta">最近處理：{actionName(latest)} · {prettyTime(latest.created_at)}</p>}
              {restrictionActive&&<p className="moderation-meta">限制原因：{restriction.reason}{restriction.ends_at?' · 至 '+new Date(restriction.ends_at).toLocaleString('zh-TW'):''}</p>}
              <div className="queue-actions">
                <button className="approve-btn" disabled={memberModerationBusy||!!restrictionActive} onClick={()=>{setSelectedMember(member);setModerationReason('');}}>記錄確認違規</button>
                {restrictionActive&&restriction.restriction_type==='temporary'&&<button className="reject-btn" disabled={memberModerationBusy} onClick={()=>revokeMemberSuspension(member.user_id)}>解除停權</button>}
              </div>
              {selectedMember?.user_id===member.user_id&&<form className="category-admin" onSubmit={e=>{e.preventDefault();applyMemberViolation(member.user_id);}}>
                <label className="field-label">確認違規原因（3–500 字）</label>
                <textarea className="text-field" rows="3" maxLength="500" value={moderationReason} onChange={e=>setModerationReason(e.target.value)} placeholder="請描述已查證的違規事實，不要填寫推測或未證實的指控。"/>
                <div className="queue-actions"><button className="write-btn" disabled={memberModerationBusy||moderationReason.trim().length<3}>{memberModerationBusy?'處理中…':'確認並依累計次數處分'}</button><button type="button" className="reject-btn" onClick={()=>setSelectedMember(null)}>取消</button></div>
                <small>系統將依第 {violations.length+1} 次違規自動套用處分；第 5 次會再要求管理員確認永久停權。</small>
              </form>}
              {actions.length>0&&<details className="member-action-history"><summary>查看處理紀錄（{actions.length}）</summary>{actions.map(a=><div className="review-history-item" key={a.id}><div className="review-history-top"><strong>{actionName(a)}</strong><time>{new Date(a.created_at).toLocaleString('zh-TW')}</time></div><p>{a.reason}</p>{a.duration_hours&&<small>處分期限：{a.duration_hours===24?'24 小時':a.duration_hours===168?'7 天':a.duration_hours===720?'30 天':a.duration_hours+' 小時'} · 預計至 {new Date(new Date(a.created_at).getTime()+a.duration_hours*3600000).toLocaleString('zh-TW')}</small>}{a.action==='revoke_suspension'&&<small>此筆紀錄代表管理員已解除暫時停權。</small>}</div>)}</details>}
            </article>;
          })}
        </div>}
        {!adminLoading&&adminTab==='history'&&<div className="review-history-list">{historyLoading?<div className="queue-empty">載入審核歷程…</div>:reviewHistory.length===0?<div className="queue-empty">目前尚無審核紀錄。</div>:reviewHistory.map(item=><article className="review-history-item" key={item.id}><div className="review-history-top"><strong>{item.content_type==='post'?'貼文':'留言'} · {item.final_status==='approved'?'通過／恢復':'退回／下架'}</strong><time>{prettyTime(item.reviewed_at)}</time></div><div className="review-history-meta"><span>{item.ai_risk_level?'AI '+item.ai_risk_level+' 級':'AI 未評分'}</span><span>{item.decision_match===null?'無法比較':item.decision_match?'與 AI 分級方向一致':'與 AI 分級方向不同'}</span></div><p>{item.ai_risk_reason||'沒有 AI 判斷理由'}</p><small>案件識別碼：{item.content_id}</small></article>)}</div>}
        {adminTab==='activity'&&<div className="activity-log-panel">{activityLogWarning&&<div className="queue-empty">注意：先前有管理操作成功執行，但其操作紀錄未能寫入。請確認資料庫權限與網路連線；此提示不代表原管理操作失敗。</div>}<div className="activity-log-controls"><label className="activity-log-search"><Search size={16}/><input value={activitySearch} onChange={e=>setActivitySearch(e.target.value)} placeholder="搜尋執行者暱稱、案件識別碼或操作內容"/>{activitySearch&&<button type="button" onClick={()=>setActivitySearch('')} aria-label="清除搜尋"><X size={15}/></button>}</label><label className="activity-log-select"><span>操作類型</span><select value={activityActionFilter} onChange={e=>setActivityActionFilter(e.target.value)}><option value="all">全部操作</option>{activityActionOptions.map(action=><option key={action} value={action}>{action}</option>)}</select></label><label className="activity-log-select"><span>日期排序</span><select value={activityDateSort} onChange={e=>setActivityDateSort(e.target.value)}><option value="newest">最新在前</option><option value="oldest">最舊在前</option></select></label></div><div className="activity-log-count">顯示 {filteredActivityLogs.length} 筆／已載入 {adminActivityLogs.length} 筆（最多 300 筆）</div>{activityLoading?<div className="queue-empty">載入管理操作紀錄…</div>:adminActivityLogs.length===0?<div className="queue-empty">目前尚無管理操作紀錄。</div>:filteredActivityLogs.length===0?<div className="queue-empty">找不到符合條件的操作紀錄，請調整搜尋或篩選。</div>:<div className="review-history-list">{filteredActivityLogs.map(item=><article className="review-history-item" key={item.id}><div className="review-history-top"><strong>{item.action_type}</strong><time>{new Date(item.created_at).toLocaleString('zh-TW')}</time></div><div className="review-history-meta"><span>執行者：{item.actor_label||'管理員'}</span><span>{item.target_type} · {item.target_label}</span></div>{item.details&&<p>{item.details}</p>}</article>)}</div>}</div>}
        {!adminLoading&&adminTab==='categories'&&<div className="category-admin"><form className="category-add-form" onSubmit={addCategory}><input className="text-field" maxLength={24} value={newCategoryName} onChange={e=>setNewCategoryName(e.target.value)} placeholder="輸入新板塊名稱"/><button className="write-btn" disabled={!newCategoryName.trim()}>新增板塊</button></form>{adminCategoryRows.map((row,index)=><div className="category-admin-row" key={row.id}><input className="text-field" maxLength={24} value={row.name} onChange={e=>setCategoryRows(old=>old.map(x=>x.id===row.id?{...x,name:e.target.value}:x))}/><button className="approve-btn" onClick={()=>saveCategory(row)}>儲存</button>{row.is_active&&<><button className="category-order-btn" title="往上移" aria-label={row.name+' 往上移'} disabled={adminCategoryRows.slice(0,index).filter(x=>x.is_active).length===0} onClick={()=>moveCategory(row,-1)}><ArrowUp size={14}/></button><button className="category-order-btn" title="往下移" aria-label={row.name+' 往下移'} disabled={adminCategoryRows.slice(index+1).filter(x=>x.is_active).length===0} onClick={()=>moveCategory(row,1)}><ArrowDown size={14}/></button></>}<button className={row.is_active?'reject-btn':'approve-btn'} onClick={()=>toggleCategory(row)}>{row.is_active?'停用':'啟用'}</button><button className="reject-btn" onClick={()=>deleteCategory(row)}>刪除</button><span>{row.is_active?'使用中':'已停用'}</span></div>)}</div>}
        {!adminLoading&&adminTab==='reports'&&(filteredOpenReports.length===0?<div className="queue-empty">目前沒有符合篩選條件的檢舉案件。</div>:filteredOpenReports.map(r=><div className={`queue-item risk-card risk-${r.ai_risk_level||'unrated'}`} key={r.target_type+':'+r.target_id}><span className="queue-category">{r.target_type==='post'?'貼文':'留言'} · {r.report_total} 位會員檢舉</span><p>{r.target_preview}</p><div className={`risk-result risk-${r.ai_risk_level||'unrated'}`}><strong>{r.ai_risk_level?`AI ${r.ai_risk_level} 級｜${r.ai_risk_level===3?'高風險':r.ai_risk_level===2?'中風險':'低風險'}`:'AI 尚未評分'}</strong></div><p className="moderation-meta">檢舉原因：{r.reasons.join('、')} · 狀態：{r.status||'待處理'} · 再審 {r.report_review_rounds||0}/2</p><p className="report-id">內容識別碼：{r.target_id}</p><div className="queue-actions"><button className="approve-btn" onClick={()=>reviewItem(r.target_type==='post'?'posts':'post_comments',r.target_id,'approved')}><CheckCircle2 size={14}/> 覆核並恢復</button><button className="reject-btn" onClick={()=>takeDownReported(r)}><X size={14}/> 確認違規下架</button><button className="reject-btn" onClick={()=>deleteContent(r.target_type,r.target_id)}><X size={14}/> 永久刪除</button><button className="reject-btn" onClick={()=>processReportGroup(r,'dismissed')}>整批不成立</button></div></div>))}
      </div></>}
    </section></div>}
  </div>;
}
