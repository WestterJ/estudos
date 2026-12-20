// 09-sincronizacao.js — Supabase: login, mesclagem de dados, sincronização e salvamento na nuvem.
// Planejador de Estudos V10.9 (ver ARQUITETURA.md). Scripts clássicos compartilham o escopo global: a ORDEM de carga em index.html importa.
        // Supabase: mantém o funcionamento local e sincroniza os dados do usuário autenticado.
        let sbClient = null;
        let sbUser = null;
        let cloudSaveTimer = null;
        let cloudSaveInFlight = false;
        let cloudSaveQueued = false;
        let dataRevision = 0;
        let startupSyncUid = null;
        let cloudStatusPollTimer = null;
        const SB_TABLE = 'study_planner_data';

        function collectContestSnapshots() {
            const snapshots={};
            const deletedMap=getDeletedContestMap();
            try {
                for(let i=0;i<localStorage.length;i++){
                    const key=localStorage.key(i);
                    if(!key || !key.startsWith('tce_contest_data_')) continue;
                    try {
                        const id=key.slice('tce_contest_data_'.length);
                        if(deletedMap[id]) continue;
                        const snap=JSON.parse(localStorage.getItem(key));
                        if(!snap || typeof snap!=='object') continue;
                        snap.prioritySettings=JSON.parse(localStorage.getItem('tce_'+id+'_priority_settings')||JSON.stringify(snap.prioritySettings||{}));
                        snap.disciplineSettings=JSON.parse(localStorage.getItem('tce_'+id+'_discipline_settings')||JSON.stringify(snap.disciplineSettings||{}));
                        snap.suggestionMode=localStorage.getItem('tce_'+id+'_suggestion_mode')||snap.suggestionMode||'priority_progress';
                        snap.deleted=unionTombstones(getTombstones(id),snap.deleted);
                        snapshots[id]=snap;
                    } catch(e) { console.warn('Snapshot local ignorado:',key,e); }
                }
                const old=(()=>{try{return JSON.parse(localStorage.getItem('tce_contest_data_'+activeContest)||'{}')||{};}catch(e){return {};}})();
                if(!deletedMap[activeContest]) snapshots[activeContest]={contestName:contests[activeContest]?.name||activeContest,masterEditalData,userProgress,studySessions,prioritySettings:getPrioritySettings(),disciplineSettings:getDisciplineSettings(),suggestionMode:getSuggestionMode(),deleted:getTombstones(activeContest),_snapshotUpdatedAt:old._snapshotUpdatedAt||new Date().toISOString()};
            } catch(e) { console.warn('Não foi possível reunir os snapshots dos concursos',e); }
            return snapshots;
        }

        // V10.46: identifica este aparelho na nuvem (código aleatório, versão do app e tipo de aparelho), sem dados pessoais.
        function aparelhoAtual(){
            let id=''; try{id=localStorage.getItem('tce_aparelho_id')||'';if(!id){id='ap-'+Math.random().toString(36).slice(2,10);localStorage.setItem('tce_aparelho_id',id);}}catch(_){id='ap-desconhecido';}
            const ua=navigator.userAgent||'';const tipo=/Android/i.test(ua)?'Android':/iPhone|iPad/i.test(ua)?'iPhone/iPad':/Windows/i.test(ua)?'Windows':/Mac/i.test(ua)?'Mac':/Linux/i.test(ua)?'Linux':'Outro';
            return {[id]:{versao:window.APP_VERSION||'',tipo,visto:new Date().toISOString()}};
        }
        function buildCurrentCloudPayload(timestamp=new Date().toISOString()) {
            const activeSnapshot={contestName:contests[activeContest]?.name||activeContest,masterEditalData,userProgress,studySessions,prioritySettings:getPrioritySettings(),disciplineSettings:getDisciplineSettings(),suggestionMode:getSuggestionMode(),deleted:getTombstones(activeContest),_snapshotUpdatedAt:timestamp};
            try{localStorage.setItem('tce_contest_data_'+activeContest,JSON.stringify(snapshotParaGravar(activeSnapshot)));}catch(e){avisarSemEspaco(e);}
            // V10.45: o concurso ativo vai só em contestSnapshots (antes também ia repetido no nível principal, dobrando o tamanho).
            return {aparelhos:aparelhoAtual(),activeContest,contests:{...contests},deletedContests:getDeletedContestMap(),prioritySettings:getPrioritySettings(),disciplineSettings:getDisciplineSettings(),suggestionMode:getSuggestionMode(),contestSnapshots:collectContestSnapshots()};
        }

        // Mescla registros por ID. Para anotações do mesmo tópico, preserva apenas o último texto salvo.
        // O carimbo notesUpdatedAt permite decidir mesmo quando dois dispositivos editaram offline.
        function mergeNoteValues(remoteValue, localValue, remoteRecord, localRecord, preferLocal) {
            if(remoteValue===undefined||remoteValue===null)return localValue;
            if(localValue===undefined||localValue===null)return remoteValue;
            const remoteTime=Date.parse(remoteRecord?.notesUpdatedAt||'')||0;
            const localTime=Date.parse(localRecord?.notesUpdatedAt||'')||0;
            if(remoteTime!==localTime&&(remoteTime||localTime))return localTime>remoteTime?localValue:remoteValue;
            return preferLocal?localValue:remoteValue;
        }
        function mergeRecordValue(field, remoteValue, localValue, preferLocal, remoteRecord, localRecord) {
            if(field==='notes'||field==='obs') return mergeNoteValues(remoteValue,localValue,remoteRecord||{},localRecord||{},preferLocal);
            if(field==='notesUpdatedAt') {
                const remoteTime=Date.parse(remoteValue||'')||0;
                const localTime=Date.parse(localValue||'')||0;
                if(remoteTime!==localTime&&(remoteTime||localTime))return localTime>remoteTime?localValue:remoteValue;
            }
            if(remoteValue===undefined || remoteValue===null || remoteValue==='') return localValue===undefined?remoteValue:localValue;
            if(localValue===undefined || localValue===null || localValue==='') return remoteValue;
            if(JSON.stringify(remoteValue)===JSON.stringify(localValue)) return remoteValue;
            if(field==='completed') return Boolean(remoteValue || localValue);
            if(field==='isReview') return Math.max(Number(remoteValue)||0,Number(localValue)||0) ? 1 : 0;
            if(['hours','questions','reviews','minutes'].includes(field)) {
                const r=Number(remoteValue), l=Number(localValue);
                if(Number.isFinite(r) && Number.isFinite(l)) return Math.max(r,l);
            }
            if(Array.isArray(remoteValue) && Array.isArray(localValue)) {
                const values=[...remoteValue];
                localValue.forEach(v=>{if(!values.some(x=>JSON.stringify(x)===JSON.stringify(v)))values.push(v);});
                return values;
            }
            if(remoteValue && localValue && typeof remoteValue==='object' && typeof localValue==='object') return {...remoteValue,...localValue};
            return preferLocal ? localValue : remoteValue;
        }
        // ===== V10.35 — Data/hora por registro (a edição mais recente vale na mesclagem) =====
        // Antes, a mesclagem ficava com o MAIOR valor de minutos/horas/questões e com o valor não vazio: ao diminuir ou apagar
        // um dado, a cópia antiga da nuvem vencia e a tela voltava ao valor anterior. Agora cada registro (sessão, progresso do
        // tópico, item do edital) recebe `updatedAt` quando muda, e na mesclagem vence o registro editado por último.
        function recHashStr(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return h;}
        function recHashMap(list){
            const m={};
            (Array.isArray(list)?list:[]).forEach(r=>{if(!r||r.id===undefined||r.id===null)return;const {updatedAt,...rest}=r;m[String(r.id)]=recHashStr(JSON.stringify(rest));});
            return m;
        }
        function recHashKey(name){return 'tce_rechash_'+(localStorage.getItem('tce_current_auth_uid')||'')+'_'+activeContest+'_'+name;}
        function recHashLists(){return [['p',userProgress],['s',studySessions],['m',masterEditalData]];}
        // Guarda o estado atual como ponto de partida (sem carimbar). force=true refaz o ponto de partida (depois de carregar dados da nuvem/outro concurso).
        function baselineRecordHashes(force){
            recHashLists().forEach(([n,l])=>{
                const k=recHashKey(n);
                try{if(force||localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(recHashMap(l)));}catch(_){}
            });
        }
        function stampChangedRecords(){
            const now=new Date().toISOString();
            recHashLists().forEach(([n,l])=>{
                const k=recHashKey(n);let prev=null;
                try{prev=JSON.parse(localStorage.getItem(k)||'null');}catch(_){}
                const next={};
                (Array.isArray(l)?l:[]).forEach(r=>{
                    if(!r||r.id===undefined||r.id===null)return;
                    const id=String(r.id);const {updatedAt,...rest}=r;const h=recHashStr(JSON.stringify(rest));next[id]=h;
                    if(prev&&prev[id]!==h)r.updatedAt=now;
                });
                try{localStorage.setItem(k,JSON.stringify(next));}catch(_){}
            });
        }

        function mergeRecordLists(remoteList, localList, preferLocal) {
            const merged=[]; const indexByKey=new Map();
            const addOrMerge=(item,source)=>{
                if(!item || typeof item!=='object') return;
                const key=(item.id!==undefined && item.id!==null && String(item.id)!=='') ? 'id:'+String(item.id) : 'json:'+JSON.stringify(item);
                if(!indexByKey.has(key)) { indexByKey.set(key,merged.length); merged.push({...item}); return; }
                const idx=indexByKey.get(key), existing=merged[idx];
                if(source==='local') {
                    // V10.35 — se os dois lados têm data de edição e ela difere, vale o registro inteiro mais recente.
                    const tRemote=Date.parse(existing.updatedAt||'')||0,tLocal=Date.parse(item.updatedAt||'')||0;
                    if((tRemote||tLocal)&&tRemote!==tLocal){merged[idx]={...(tLocal>tRemote?item:existing)};return;}
                    const result={...existing,...item};
                    const fields=new Set([...Object.keys(existing),...Object.keys(item)]);
                    fields.forEach(field=>{result[field]=mergeRecordValue(field,existing[field],item[field],preferLocal,existing,item);});
                    merged[idx]=result;
                }
            };
            (Array.isArray(remoteList)?remoteList:[]).forEach(item=>addOrMerge(item,'remote'));
            (Array.isArray(localList)?localList:[]).forEach(item=>addOrMerge(item,'local'));
            return merged;
        }
        function mergeSettingsObjects(remoteValue, localValue, preferLocal) {
            const remote=(remoteValue && typeof remoteValue==='object' && !Array.isArray(remoteValue))?remoteValue:{};
            const local=(localValue && typeof localValue==='object' && !Array.isArray(localValue))?localValue:{};
            const merged={...remote};
            Object.entries(local).forEach(([key,value])=>{
                const current=remote[key];
                if(value && typeof value==='object' && !Array.isArray(value)) merged[key]=mergeSettingsObjects(current,value,preferLocal);
                else if(value!==undefined && value!==null && value!=='' && (!Object.prototype.hasOwnProperty.call(remote,key) || preferLocal)) merged[key]=value;
                else if(!Object.prototype.hasOwnProperty.call(remote,key)) merged[key]=value;
            });
            return merged;
        }
        // V10.30 — Datas importantes: mescla por id (nenhum aparelho apaga as datas do outro) e respeita as excluídas.
        function mergeImportantDateLists(a,b,deleted){
            const del=new Set((deleted||[]).map(String));const map=new Map();
            const put=(item,preferNew)=>{
                if(!item||!item.id||del.has(String(item.id)))return;
                const cur=map.get(item.id);if(!cur){map.set(item.id,item);return;}
                const tc=Date.parse(cur.updatedAt||'')||0,tn=Date.parse(item.updatedAt||'')||0;
                if(tn>tc||(tn===tc&&preferNew))map.set(item.id,item);
            };
            (Array.isArray(a)?a:[]).forEach(i=>put(i,false));(Array.isArray(b)?b:[]).forEach(i=>put(i,true));
            return [...map.values()];
        }
        function withMergedImportantDates(target,remoteCfg,localCfg){
            const rd=remoteCfg&&remoteCfg.importantDates,ld=localCfg&&localCfg.importantDates;
            const deleted=[...new Set([...(remoteCfg&&remoteCfg.importantDatesDeleted||[]),...(localCfg&&localCfg.importantDatesDeleted||[])].map(String))].slice(-500);
            if(!Array.isArray(rd)&&!Array.isArray(ld)&&!deleted.length)return target;
            return {...target,importantDates:mergeImportantDateLists(rd,ld,deleted),importantDatesDeleted:deleted};
        }
        function mergeContestSnapshot(remoteSnap, localSnap) {
            const remote=(remoteSnap && typeof remoteSnap==='object')?expandirSnapshot(remoteSnap):{};
            const local=(localSnap && typeof localSnap==='object')?expandirSnapshot(localSnap):{};
            const remoteTime=Date.parse(remote._snapshotUpdatedAt||'')||0;
            const localTime=Date.parse(local._snapshotUpdatedAt||'')||0;
            const preferLocal=localTime>=remoteTime;
            const dead=unionTombstones(remote.deleted,local.deleted);
            const deadItems=new Set(dead.items),deadSessions=new Set(dead.sessions);
            return {
                ...remote,
                ...local,
                contestName: local.contestName || remote.contestName,
                masterEditalData: mergeRecordLists(remote.masterEditalData,local.masterEditalData,preferLocal).filter(x=>!deadItems.has(String(x.id))),
                userProgress: mergeRecordLists(remote.userProgress,local.userProgress,preferLocal).filter(x=>!deadItems.has(String(x.id))),
                studySessions: mergeRecordLists(remote.studySessions,local.studySessions,preferLocal).filter(x=>!deadSessions.has(String(x.id))),
                deleted: dead,
                prioritySettings: mergeSettingsObjects(remote.prioritySettings,local.prioritySettings,preferLocal),
                disciplineSettings: mergeSettingsObjects(remote.disciplineSettings,local.disciplineSettings,preferLocal),
                suggestionMode: (preferLocal && local.suggestionMode) ? local.suggestionMode : (remote.suggestionMode || local.suggestionMode || 'priority_progress'),
                _snapshotUpdatedAt: new Date(Math.max(remoteTime,localTime,Date.now())).toISOString()
            };
        }
        function mergeContestSnapshots(remotePayload, localPayload, preferRemote = false) {
            const deletedMap=mergeDeletedContestMaps(remotePayload?.deletedContests||{},localPayload?.deletedContests||getDeletedContestMap());
            const remoteSnapshots=(remotePayload && remotePayload.contestSnapshots && typeof remotePayload.contestSnapshots==='object')?remotePayload.contestSnapshots:{};
            const localSnapshots=(localPayload && localPayload.contestSnapshots && typeof localPayload.contestSnapshots==='object')?localPayload.contestSnapshots:{};
            const merged={};
            Object.entries(remoteSnapshots).forEach(([id,snap])=>{if(!deletedMap[id])merged[id]=expandirSnapshot(snap);});
            // Compatibilidade com versões antigas que só guardavam o concurso ativo no nível principal.
            const remoteActive=remotePayload && remotePayload.activeContest;
            if(remoteActive && !deletedMap[remoteActive] && !merged[remoteActive] && (Array.isArray(remotePayload.masterEditalData)||Array.isArray(remotePayload.userProgress))) {
                merged[remoteActive]={contestName:remotePayload.contests?.[remoteActive]?.name||remoteActive,masterEditalData:remotePayload.masterEditalData||[],userProgress:remotePayload.userProgress||remotePayload.masterEditalData||[],studySessions:remotePayload.studySessions||[],prioritySettings:remotePayload.prioritySettings||{},disciplineSettings:remotePayload.disciplineSettings||{},suggestionMode:remotePayload.suggestionMode||'priority_progress'};
            }
            Object.entries(localSnapshots).forEach(([id,localSnap])=>{
                if(deletedMap[id]||!localSnap || typeof localSnap!=='object') return;
                const remoteSnap=merged[id];
                merged[id]=remoteSnap ? (preferRemote ? remoteSnap : mergeContestSnapshot(remoteSnap,localSnap)) : expandirSnapshot(localSnap);
            });
            return merged;
        }

        async function upsertCloudPayloadSafely(localPayload, uid) {
            if(!sbClient || !uid) throw new Error('Sessão Supabase não disponível.');
            const {data:remoteRow,error:readError}=await sbClient.from(SB_TABLE).select('data, updated_at').eq('user_id',uid).maybeSingle();
            if(readError) throw readError; // Nunca tenta gravar por cima se não conseguiu ler a cópia atual.
            const remotePayload=remoteRow && remoteRow.data && typeof remoteRow.data==='object'?remoteRow.data:{};
            // V10.43: outro aparelho restaurou uma versão mais nova que a deste: adota a versão da nuvem em vez de somar.
            if(restauracaoMaisNova(remotePayload)){adotarPayloadRestaurado(remotePayload);return {savedAt:(remoteRow&&remoteRow.updated_at)||new Date().toISOString(),mergedPayload:remotePayload,restaurado:true};}
            // A marca da última restauração conhecida por este aparelho segue junto, para chegar aos outros aparelhos.
            const marcaRestauro=marcaLocalRestauro();
            if(marcaRestauro && !(String(remotePayload.restauradoEm||'')>=marcaRestauro)) localPayload={...localPayload,restauradoEm:marcaRestauro};
            const deletedContestMap=mergeDeletedContestMaps(remotePayload.deletedContests||{},localPayload.deletedContests||getDeletedContestMap());
            localPayload={...localPayload,deletedContests:deletedContestMap};
            const remoteContestIds=Object.keys((remotePayload.contests&&typeof remotePayload.contests==='object')?remotePayload.contests:{}).concat(Object.keys((remotePayload.contestSnapshots&&typeof remotePayload.contestSnapshots==='object')?remotePayload.contestSnapshots:{}));
            const remoteIds=remoteContestIds.filter(id=>!deletedContestMap[id]);
            if(isPristineLocalState()&&remoteIds.some(id=>id!==DEFAULT_CONTEST_ID)){
                localPayload={...localPayload,contests:{},contestSnapshots:{},activeContest:(remotePayload.activeContest&&remotePayload.activeContest!==DEFAULT_CONTEST_ID&&!deletedContestMap[remotePayload.activeContest])?remotePayload.activeContest:remoteIds.find(id=>id!==DEFAULT_CONTEST_ID)};
            }
            const mergedSnapshots=mergeContestSnapshots(remotePayload,localPayload);
            const remoteContests=remotePayload.contests && typeof remotePayload.contests==='object'?remotePayload.contests:{};
            const localContests=localPayload.contests && typeof localPayload.contests==='object'?localPayload.contests:{};
            const mergedContests={};
            Object.entries(remoteContests).forEach(([id,cfg])=>{if(!deletedContestMap[id])mergedContests[id]=cfg;});
            Object.entries(localContests).forEach(([id,localCfg])=>{
                if(deletedContestMap[id])return;
                const remoteCfg=mergedContests[id];
                if(!remoteCfg) { mergedContests[id]=localCfg; return; }
                if(id===localPayload.activeContest) { mergedContests[id]=withMergedImportantDates({...remoteCfg,...localCfg},remoteCfg,localCfg); return; }
                const localTime=Date.parse(localCfg?._updatedAt||'')||0;
                const remoteTime=Date.parse(remoteCfg?._updatedAt||'')||0;
                // Não deixar um nome genérico reconstruído a partir do ID apagar o nome remoto conhecido.
                if(!localTime && localCfg?.name===id && remoteCfg?.name && remoteCfg.name!==id) return;
                mergedContests[id]=withMergedImportantDates((localTime&&localTime>remoteTime)?{...remoteCfg,...localCfg}:remoteCfg,remoteCfg,localCfg);
            });
            Object.keys(mergedSnapshots).forEach(id=>{
                if(deletedContestMap[id]){delete mergedSnapshots[id];return;}
                if(!mergedContests[id]) mergedContests[id]={name:mergedSnapshots[id]?.contestName||id,board:'',date:''};
            });
            let resolvedActive=localPayload.activeContest;
            if(!resolvedActive||deletedContestMap[resolvedActive]||!mergedContests[resolvedActive]){
                resolvedActive=Object.keys(mergedContests).sort((a,b)=>String(mergedContests[a]?.name||a).localeCompare(String(mergedContests[b]?.name||b),'pt-BR'))[0];
                if(!resolvedActive){resolvedActive='concurso-restaurado-'+Date.now();mergedContests[resolvedActive]={name:'Concurso restaurado',board:'',date:''};mergedSnapshots[resolvedActive]={contestName:'Concurso restaurado',masterEditalData:[],userProgress:[],studySessions:[],prioritySettings:{},disciplineSettings:{},suggestionMode:'priority_progress',_snapshotUpdatedAt:new Date().toISOString()};}
            }
            const mergedPayload={...remotePayload,...localPayload,activeContest:resolvedActive,deletedContests:deletedContestMap,contests:mergedContests,contestSnapshots:mergedSnapshots};
            // V10.45: os dados do concurso ficam só em contestSnapshots. A cópia antiga do concurso ativo no nível principal
            // é removida (versões até a V10.44 ainda a gravam; ela some na próxima gravação de um aparelho atualizado).
            // As configurações (pequenas) continuam no nível principal por compatibilidade.
            delete mergedPayload.userProgress; delete mergedPayload.studySessions; delete mergedPayload.masterEditalData;
            // V10.46: versão de cada aparelho (para saber quando todos já leem o formato compacto) e gravação compacta (V10.47).
            mergedPayload.aparelhos={...(remotePayload.aparelhos&&typeof remotePayload.aparelhos==='object'?remotePayload.aparelhos:{}),...(localPayload.aparelhos||{})};
            if(ESCRITA_COMPACTA) Object.keys(mergedSnapshots).forEach(id=>{mergedSnapshots[id]=compactarSnapshot(mergedSnapshots[id]);});
            const activeMerged=mergedSnapshots[resolvedActive];
            if(activeMerged) Object.assign(mergedPayload,{prioritySettings:activeMerged.prioritySettings||{},disciplineSettings:activeMerged.disciplineSettings||{},suggestionMode:activeMerged.suggestionMode||'priority_progress'});
            const savedAt=new Date().toISOString();
            const {error:writeError}=await sbClient.from(SB_TABLE).upsert({user_id:uid,data:mergedPayload,updated_at:savedAt},{onConflict:'user_id'});
            if(writeError) throw writeError;
            return {savedAt,mergedPayload};
        }

        function persistSnapshotMapToLocal(snapshotMap) {
            const deletedMap=getDeletedContestMap();
            Object.entries(snapshotMap||{}).forEach(([id,snapshot])=>{
                if(deletedMap[id]||!snapshot || typeof snapshot!=='object') return;
                localStorage.setItem('tce_contest_data_'+id,JSON.stringify(snapshotParaGravar(snapshot)));
                if(snapshot.prioritySettings) localStorage.setItem('tce_'+id+'_priority_settings',JSON.stringify(snapshot.prioritySettings));
                if(snapshot.disciplineSettings) localStorage.setItem('tce_'+id+'_discipline_settings',JSON.stringify(snapshot.disciplineSettings));
                if(snapshot.suggestionMode) localStorage.setItem('tce_'+id+'_suggestion_mode',snapshot.suggestionMode);
                if(snapshot.deleted) setTombstones(id,unionTombstones(getTombstones(id),snapshot.deleted));
            });
        }
        function adoptMergedCloudPayloadLocally(payload) {
            if(!payload || typeof payload!=='object') return;
            const deletedMap=setDeletedContestMap(mergeDeletedContestMaps(getDeletedContestMap(),payload.deletedContests||{}));
            if(isPristineLocalState()&&payload.contests&&typeof payload.contests==='object'){
                const otherIds=Object.keys(payload.contests).filter(id=>id!==DEFAULT_CONTEST_ID&&!deletedMap[id]);
                if(otherIds.length){
                    delete contests[DEFAULT_CONTEST_ID];
                    try{localStorage.removeItem('tce_contest_data_'+DEFAULT_CONTEST_ID);}catch(e){}
                    activeContest=(payload.activeContest&&payload.contests[payload.activeContest]&&payload.activeContest!==DEFAULT_CONTEST_ID&&!deletedMap[payload.activeContest])?payload.activeContest:otherIds[0];
                }
            }
            if(payload.contests && typeof payload.contests==='object'){
                const previousContests=contests;
                contests={...contests,...payload.contests};
                Object.keys(payload.contests).forEach(id=>{if(previousContests[id])contests[id]=withMergedImportantDates(contests[id],payload.contests[id],previousContests[id]);});
            }
            Object.keys(contests).forEach(id=>{if(deletedMap[id])delete contests[id];});
            Object.keys(deletedMap).forEach(id=>purgeContestLocalStorage(id));
            if(!contests[activeContest])activeContest=(payload.activeContest&&contests[payload.activeContest])?payload.activeContest:Object.keys(contests)[0];
            if(!activeContest){activeContest='concurso-restaurado-'+Date.now();contests[activeContest]={name:'Concurso restaurado',board:'',date:''};}
            localStorage.setItem('tce_contests',JSON.stringify(contests));
            localStorage.setItem('tce_active_contest',activeContest);
            const rawSnapshots=payload.contestSnapshots && typeof payload.contestSnapshots==='object'?payload.contestSnapshots:{};
            const snapshots={};Object.entries(rawSnapshots).forEach(([id,snap])=>{if(!deletedMap[id])snapshots[id]=snap;});
            persistSnapshotMapToLocal(snapshots);
            const activeSnapshot=snapshots[activeContest];
            if(activeSnapshot) {
                restoreSnapshotToMemory(activeSnapshot);
                localStorage.setItem('tce_go_pro_data',JSON.stringify(userProgress));
                localStorage.setItem('tce_go_pro_sessions',JSON.stringify(studySessions));
                localStorage.setItem('tce_master_edital',JSON.stringify(masterEditalData));
                if(activeSnapshot.prioritySettings) localStorage.setItem('tce_'+activeContest+'_priority_settings',JSON.stringify(activeSnapshot.prioritySettings));
                if(activeSnapshot.disciplineSettings) localStorage.setItem('tce_'+activeContest+'_discipline_settings',JSON.stringify(activeSnapshot.disciplineSettings));
                if(activeSnapshot.suggestionMode) localStorage.setItem('tce_'+activeContest+'_suggestion_mode',activeSnapshot.suggestionMode);
            }
            try { renderContestSelector(); initCronogramaFilters(); initRegistrationForm(); initEditalFilters(); renderSessionsList(); renderRecentRotation(); renderPriorityDisciplineProgress(); renderDashboard(); renderCustomization(); updateContestHeader(); applyPriorityColors(); }
            catch(error) { console.warn('Não foi possível atualizar algum painel após a mesclagem:',error); }
        }

        function saveSupabaseSettings() {
            const url = document.getElementById('sb-url').value.trim();
            const key = document.getElementById('sb-key').value.trim();
            if (!url || !key) {
                showCustomDialog('Configuração incompleta', 'Informe Project URL e a chave pública (publishable/anon).');
                return;
            }
            saveSupabaseSettingsQuietly(url,key);
            const emailField=document.getElementById('sb-email');
            if(emailField && emailField.value.trim()) localStorage.setItem('tce_sb_email',emailField.value.trim());
            updateCloudStatus('Configuração guardada; entre na conta');
            showCustomDialog('Configuração guardada', 'Agora informe o e-mail e a senha da conta do aplicativo e clique em “Entrar e sincronizar”. Depois escolha baixar os dados da nuvem ou enviar os dados locais.');
        }

        let sbClientConfigSignature = '';
        function initializeSupabase() {
            const url = (document.getElementById('sb-url').value || localStorage.getItem('tce_sb_url') || '').trim().replace(/\/$/,'');
            const key = (document.getElementById('sb-key').value || localStorage.getItem('tce_sb_key') || '').trim();
            if (!url || !key || !window.supabase || typeof window.supabase.createClient !== 'function') return false;
            try {
                const signature = url + '|' + key;
                if (!sbClient || sbClientConfigSignature !== signature) {
                    sbClient = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
                    sbClientConfigSignature = signature;
                    if (typeof window.attachPlannerAuthListener === 'function') window.attachPlannerAuthListener(sbClient);
                }
                return true;
            } catch (e) {
                updateCloudStatus('Erro na configuração');
                return false;
            }
        }

        // V10.30 — "há 2 dias" em vez de só a data; marca como desatualizado após 24h.
        function formatSavedRelative(value){
            const t=value?new Date(value).getTime():NaN;
            if(!Number.isFinite(t))return {text:'ainda não salvo',stale:false};
            const min=Math.max(0,Math.round((Date.now()-t)/60000));
            if(min<1)return {text:'agora',stale:false};
            if(min<60)return {text:`há ${min} min`,stale:false};
            const h=Math.floor(min/60);if(h<24)return {text:`há ${h} h`,stale:false};
            const d=Math.floor(h/24);return {text:`há ${d} dia${d===1?'':'s'}`,stale:true};
        }
        function formatSavedAt(value) {
            if(!value) return 'ainda não salvo';
            const date=new Date(value);
            if(Number.isNaN(date.getTime())) return 'ainda não salvo';
            return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(date);
        }
        function storageStatusKeys() {
            const uid=sbUser&&sbUser.id;
            return uid ? {
                mode:'tce_last_saved_mode_'+uid,
                local:'tce_last_local_saved_at_'+uid,
                cloud:'tce_last_cloud_saved_at_'+uid
            } : {mode:'tce_last_saved_mode_local',local:'tce_last_local_saved_at',cloud:null};
        }
        function recordLocalSave() {
            const now=new Date().toISOString();
            const keys=storageStatusKeys();
            localStorage.setItem(keys.local,now);
            localStorage.setItem(keys.mode,'Local');
            return now;
        }
        function recordCloudSave(timestamp=new Date().toISOString()) {
            if(!sbUser || !sbUser.id) return;
            const keys=storageStatusKeys();
            localStorage.setItem(keys.cloud,timestamp);
            localStorage.setItem(keys.mode,'Nuvem');
        }
        function updateCloudStatus(message) {
            const el=document.getElementById('cloud-status');if(el)el.textContent=message;
            const keys=storageStatusKeys();
            const detail=document.getElementById('cloud-save-detail');
            if(detail){
                const localAt=localStorage.getItem(keys.local);
                const cloudAt=keys.cloud?localStorage.getItem(keys.cloud):null;
                detail.textContent=`${message}. Último salvamento local: ${formatSavedAt(localAt)}. Última atualização confirmada na nuvem: ${sbUser?formatSavedAt(cloudAt):'não conectado'}. O horário da nuvem é consultado no servidor.`;
            }
            const button=document.getElementById('header-cloud-status');
            if(!button)return;
            const modeValue=localStorage.getItem(keys.mode)||'Local';
            const cloud=!!(sbUser && keys.cloud && modeValue==='Nuvem' && localStorage.getItem(keys.cloud));
            const mode=cloud?'Nuvem':'Local';
            const savedAt=cloud?localStorage.getItem(keys.cloud):localStorage.getItem(keys.local);
            const savedLabel=formatSavedAt(savedAt);
            const rel=formatSavedRelative(savedAt);
            // V10.32 — só alerta (âmbar) quando há alteração local ainda não confirmada na nuvem; "há 2 dias" sem alteração é normal.
            const localSavedAt=localStorage.getItem(keys.local);
            const pending=!!(cloud&&localSavedAt&&Date.parse(localSavedAt)-Date.parse(savedAt)>60000);
            button.classList.remove('local','cloud','error','stale');
            button.classList.add(cloud?'cloud':'local');
            if(pending)button.classList.add('stale');
            button.innerHTML=`<i class="fa-solid ${cloud?(pending?'fa-triangle-exclamation':'fa-cloud-arrow-up'):'fa-hard-drive'}"></i><span id="header-cloud-status-text"><span class="cloud-mode">${mode} · </span>${pending?'pendente · ':''}${rel.text}</span>`;
            button.title=`${cloud?'Última atualização confirmada na nuvem':'Último salvamento local'}: ${savedLabel}. Clique para abrir as configurações.`;
        }

        async function testSupabaseConnection() {
            const url=(document.getElementById('sb-url').value||localStorage.getItem('tce_sb_url')||'').trim().replace(/\/$/,'');
            const key=(document.getElementById('sb-key').value||localStorage.getItem('tce_sb_key')||'').trim();
            if(!url||!key)return showCustomDialog('Dados de conexão necessários','Informe a URL do projeto e a chave pública, depois clique em Salvar conexão.');
            if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url))return showCustomDialog('Confira a URL','Informe a URL base do projeto, no formato https://seu-projeto.supabase.co, sem caminhos extras.');
            updateCloudStatus('Testando conexão...');
            try {
                const resp=await fetch(url+'/auth/v1/health',{method:'GET',headers:{apikey:key}});
                if(!resp.ok) {
                    const detail=(await resp.text()).slice(0,300);
                    updateCloudStatus('Falha no teste de conexão');
                    return showCustomDialog('A API respondeu com erro',`HTTP ${resp.status}. Verifique se a URL e a chave pública pertencem ao mesmo projeto. ${detail}`);
                }
                const health=await resp.json().catch(()=>({}));
                saveSupabaseSettingsQuietly(url,key);
                let detail='A API de autenticação do projeto respondeu corretamente.';
                if(sbUser && sbClient){
                    const {error}=await sbClient.from(SB_TABLE).select('user_id').limit(1);
                    if(error) detail+=' A API respondeu, mas a tabela '+SB_TABLE+' não pôde ser lida nesta sessão: '+error.message;
                    else detail+=' A tabela '+SB_TABLE+' também respondeu para a conta conectada.';
                } else detail+=' Próximo passo: entre com e-mail ou Google para testar o acesso protegido aos dados.';
                updateCloudStatus('Conexão com Supabase validada');
                showCustomDialog('Conexão validada',detail,'fa-solid fa-circle-check');
            } catch(e) {
                updateCloudStatus('Falha no teste de conexão');
                showCustomDialog('Não foi possível testar',`O navegador não conseguiu alcançar a API. Confira sua internet, URL e chave. Detalhe: ${e.message}`);
            }
        }
        function saveSupabaseSettingsQuietly(url,key){
            localStorage.setItem('tce_sb_url',url);localStorage.setItem('tce_sb_key',key);
            document.getElementById('sb-url').value=url;document.getElementById('sb-key').value=key;
            initializeSupabase();
        }
        // Entrar, criar conta, Google e sair ficam em auth.js (window.signInSupabase etc.), que serve a tela de login e o cartão de Configurações.

        async function resolveInitialCloudSync() {
            const { data, error } = await sbClient.from(SB_TABLE).select('data, updated_at').eq('user_id', sbUser.id).maybeSingle();
            if (error) {
                updateCloudStatus('Erro ao ler nuvem');
                return showCustomDialog('Erro de sincronização', error.message + '\nConfira se criou a tabela e as políticas RLS do SQL fornecido.');
            }
            if (!data) {
                showCustomDialog('Primeira sincronização', 'Ainda não há dados na nuvem para esta conta. Escolha “Enviar dados atuais à nuvem” para gravar o progresso deste navegador.');
                updateCloudStatus('Conectado; nuvem ainda vazia');
                return;
            }
            if(data.updated_at) {
                const keys=storageStatusKeys();
                if(keys.cloud) localStorage.setItem(keys.cloud,data.updated_at);
                if(!localStorage.getItem(keys.mode)) localStorage.setItem(keys.mode,'Nuvem');
            }
            showCustomDialog('Dados encontrados na nuvem', 'Para evitar sobrescrever seu progresso, abra “Sincronização manual e recuperação (avançado)” abaixo e escolha “Baixar dados da nuvem” para carregar os dados remotos ou “Enviar dados atuais à nuvem” para mesclar os concursos locais com os remotos. A sincronização preserva concursos remotos que não estão ativos neste navegador.');
            updateCloudStatus('Conectado; dados remotos encontrados');
        }

        async function refreshCloudTimestampFromServer() {
            if(!sbClient || !sbUser || document.visibilityState==='hidden') return;
            try {
                const {data,error}=await sbClient.from(SB_TABLE).select('updated_at').eq('user_id',sbUser.id).maybeSingle();
                if(error) throw error;
                if(data && data.updated_at) {
                    // V10.44: se a nuvem mudou desde a última leitura/gravação deste aparelho, outro aparelho lançou algo:
                    // baixa e soma (sem apagar nada local). Antes só o horário era atualizado e os dados ficavam velhos.
                    const keys=storageStatusKeys();
                    const conhecido=Date.parse((keys.cloud&&localStorage.getItem(keys.cloud))||'')||0;
                    if((Date.parse(data.updated_at)||0)>conhecido){
                        if(cloudSaveTimer||cloudSaveInFlight||usuarioEditandoAgora()) return; // tenta de novo no próximo ciclo
                        await syncSupabase('download',true,false);
                        return;
                    }
                    recordCloudSave(data.updated_at);
                    updateCloudStatus('Conectado à nuvem');
                }
            } catch(error) {
                console.warn('Não foi possível atualizar o horário confirmado da nuvem:',error);
            }
        }
        // Não atualiza a tela por baixo de quem está digitando ou com uma janela aberta.
        function usuarioEditandoAgora(){
            const el=document.activeElement;
            if(el&&el.matches&&el.matches('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable="true"]')) return true;
            return [...document.querySelectorAll('[role="dialog"],#custom-modal,#session-edit-modal,.c-modal')].some(d=>d.offsetParent!==null&&!d.classList.contains('hidden'));
        }
        function startCloudTimestampPolling() {
            if(cloudStatusPollTimer) clearInterval(cloudStatusPollTimer);
            cloudStatusPollTimer=setInterval(()=>refreshCloudTimestampFromServer(),30000);
            document.addEventListener('visibilitychange',()=>{
                if(document.visibilityState==='visible') refreshCloudTimestampFromServer();
            });
            window.addEventListener('focus',()=>refreshCloudTimestampFromServer());
        }

        async function syncSupabase(mode, silent = false, preferRemote = false) {
            if (!sbClient || !sbUser) {
                if (!initializeSupabase()) return showCustomDialog('Configuração necessária', 'Informe e guarde as configurações e entre na conta primeiro.');
                const { data } = await sbClient.auth.getUser();
                sbUser = data && data.user ? data.user : null;
            }
            if (!sbUser) return showCustomDialog('Entre primeiro', 'Faça login antes de sincronizar.');
            updateCloudStatus('Sincronizando...');
            if (mode === 'upload') {
                try {
                    const payload=buildCurrentCloudPayload();
                    const syncResult=await upsertCloudPayloadSafely(payload,sbUser.id);
                    if(syncResult.restaurado){recordCloudSave(syncResult.savedAt);updateCloudStatus('Versão restaurada aplicada');return showCustomDialog('Versão restaurada','Outro aparelho restaurou uma versão dos seus dados. Este aparelho passou a usar essa versão, e nada foi enviado.');}
                    adoptMergedCloudPayloadLocally(syncResult.mergedPayload);
                    recordCloudSave(syncResult.savedAt);updateCloudStatus('Sincronizado com a nuvem');
                    return showCustomDialog('Sincronização concluída','Os registros locais e remotos foram mesclados por item. Os lançamentos recebidos da nuvem também foram aplicados neste dispositivo.');
                } catch(error) {
                    updateCloudStatus('Erro ao enviar');
                    return showCustomDialog('Falha ao enviar',String(error.message||error)+'\nNada foi enviado porque a leitura/mesclagem segura falhou. Confira a tabela e as políticas RLS.');
                }
            }
            const { data, error } = await sbClient.from(SB_TABLE).select('data, updated_at').eq('user_id', sbUser.id).maybeSingle();
            if (error) {
                updateCloudStatus('Erro ao baixar');
                if (silent) throw error;
                return showCustomDialog('Falha ao baixar', error.message);
            }
            if (!data || !data.data) {
                if (silent) return false;
                return showCustomDialog('Nuvem vazia', 'Não há dados salvos para esta conta.');
            }
            // V10.43: versão restaurada em outro aparelho: substitui os dados deste em vez de somar.
            if (restauracaoMaisNova(data.data)) {
                adotarPayloadRestaurado(data.data);
                recordCloudSave(data.updated_at || new Date().toISOString());
                updateCloudStatus('Versão restaurada aplicada');
                if (!silent) showCustomDialog('Versão restaurada', 'Este aparelho recebeu a versão restaurada dos seus dados.');
                return true;
            }

            // O download combina os mapas de concursos: o remoto vence para IDs presentes nos dois lados;
            // os concursos existentes só localmente são preservados em vez de desaparecerem.
            let localContests={};try{localContests=JSON.parse(localStorage.getItem('tce_contests')||'{}')||{};}catch(e){}
            const remoteDeleted=data.data.deletedContests&&typeof data.data.deletedContests==='object'?data.data.deletedContests:{};
            setDeletedContestMap(mergeDeletedContestMaps(getDeletedContestMap(),remoteDeleted));
            const deletedMap=getDeletedContestMap();
            const remoteContests=data.data.contests&&typeof data.data.contests==='object'?data.data.contests:{};
            contests={...localContests,...remoteContests};Object.keys(contests).forEach(id=>{if(deletedMap[id])delete contests[id];});
            const localSnapshots=collectContestSnapshots();
            let remoteSnapshots=data.data.contestSnapshots&&typeof data.data.contestSnapshots==='object'?data.data.contestSnapshots:{};
            Object.keys(remoteSnapshots).forEach(id=>{if(deletedMap[id])delete remoteSnapshots[id];});
            if(data.data.activeContest && !remoteSnapshots[data.data.activeContest] && (Array.isArray(data.data.masterEditalData)||Array.isArray(data.data.userProgress))) {
                remoteSnapshots={...remoteSnapshots,[data.data.activeContest]:{contestName:data.data.contests?.[data.data.activeContest]?.name||data.data.activeContest,masterEditalData:data.data.masterEditalData||[],userProgress:data.data.userProgress||data.data.masterEditalData||[],studySessions:data.data.studySessions||[],prioritySettings:data.data.prioritySettings||{},disciplineSettings:data.data.disciplineSettings||{},suggestionMode:data.data.suggestionMode||'priority_progress'}};
            }
            // Download também mescla registros de cada concurso: não substitui o snapshot local inteiro.
            const allSnapshots=mergeContestSnapshots({...data.data,deletedContests:deletedMap,contestSnapshots:remoteSnapshots},{activeContest,deletedContests:deletedMap,contestSnapshots:localSnapshots},preferRemote);
            // Mantém o concurso selecionado neste aparelho, salvo se ele tiver sido excluído.
            if((!contests[activeContest]||deletedMap[activeContest])&&data.data.activeContest&&contests[data.data.activeContest]&&!deletedMap[data.data.activeContest]) activeContest=data.data.activeContest;
            if(!contests[activeContest]||deletedMap[activeContest]) activeContest=Object.keys(contests)[0]||'concurso-restaurado-'+Date.now();
            if(!contests[activeContest])contests[activeContest]={name:activeContest.includes('restaurado')?'Concurso restaurado':(activeContest===DEFAULT_CONTEST_ID?DEFAULT_CONTEST_NAME:activeContest),board:'',date:''};
            Object.keys(allSnapshots).forEach(id=>{if(!contests[id])contests[id]={name:allSnapshots[id]?.contestName||id,board:'',date:''};});
            localStorage.setItem('tce_active_contest',activeContest);
            localStorage.setItem('tce_contests',JSON.stringify(contests));
            localStorage.setItem('tce_deleted_contests',JSON.stringify(deletedMap));
            persistSnapshotMapToLocal(allSnapshots);
            const activeSnapshot=allSnapshots[activeContest];
            if(activeSnapshot) restoreSnapshotToMemory(activeSnapshot);
            else if(data.data.activeContest===activeContest&&!deletedMap[activeContest]) {
                if(Array.isArray(data.data.masterEditalData))masterEditalData=data.data.masterEditalData;
                if(Array.isArray(data.data.userProgress))userProgress=data.data.userProgress;
                if(Array.isArray(data.data.studySessions))studySessions=data.data.studySessions;
            } else { masterEditalData=[];userProgress=[];studySessions=[]; }
            localStorage.setItem('tce_contest_data_'+activeContest,JSON.stringify(snapshotParaGravar({...buildCurrentSnapshotForStorage(),_snapshotUpdatedAt:activeSnapshot?._snapshotUpdatedAt||new Date().toISOString()})));
            localStorage.setItem('tce_go_pro_data', JSON.stringify(userProgress));
            localStorage.setItem('tce_go_pro_sessions', JSON.stringify(studySessions));
            localStorage.setItem('tce_master_edital', JSON.stringify(masterEditalData));
            renderContestSelector();
            if(data.updated_at) recordCloudSave(data.updated_at); else recordCloudSave(new Date().toISOString());
            initCronogramaFilters();renderSessionsList();renderRecentRotation();renderPriorityDisciplineProgress();renderDashboard();renderCustomization();updateContestHeader();applyPriorityColors();
            updateCloudStatus('Dados baixados da nuvem');
            if (!silent) showCustomDialog('Download concluído','Os dados locais e remotos foram mesclados por item. Lançamentos exclusivos de cada dispositivo foram preservados.');
            return true;
        }

        // Na abertura, decide a direção da sincronização pelo timestamp confirmado
        // da nuvem e pelo snapshot local, sem transformar a leitura em um upload.
        async function syncInitialStateAutomatically() {
            if (!sbClient || !sbUser) return;
            const { data, error } = await sbClient.from(SB_TABLE).select('data, updated_at').eq('user_id', sbUser.id).maybeSingle();
            if (error) throw error;
            if (!data || !data.data) {
                await syncLatestChangesToCloud();
                return;
            }
            let localUpdatedAt = 0;
            try {
                const snapshot = JSON.parse(localStorage.getItem('tce_contest_data_' + activeContest) || 'null');
                localUpdatedAt = Date.parse(snapshot?._snapshotUpdatedAt || '') || 0;
            } catch (_) {}
            const remoteUpdatedAt = Date.parse(data.updated_at || '') || 0;
            if (remoteUpdatedAt > localUpdatedAt) {
                await syncSupabase('download', true, true);
            } else {
                await syncLatestChangesToCloud();
            }
        }

        function buildCurrentSnapshotForStorage(timestamp=new Date().toISOString()) {
            return {contestName:contests[activeContest]?.name||activeContest,masterEditalData,userProgress,studySessions,prioritySettings:getPrioritySettings(),disciplineSettings:getDisciplineSettings(),suggestionMode:getSuggestionMode(),deleted:getTombstones(activeContest),_snapshotUpdatedAt:timestamp};
        }

        function scheduleCloudAutoSave() {
            if(!sbClient || !sbUser){updateCloudStatus('Salvo neste dispositivo; nuvem não conectada');return;}
            clearTimeout(cloudSaveTimer);
            updateCloudStatus('Salvo localmente; aguardando sincronização automática');
            cloudSaveTimer=setTimeout(()=>syncLatestChangesToCloud(),1200);
        }
        async function syncLatestChangesToCloud() {
            if(!sbClient||!sbUser)return;
            if(cloudSaveInFlight){cloudSaveQueued=true;return;}
            cloudSaveInFlight=true;
            const uid=sbUser.id;
            let semEspacoLocal=false;
            try{
                do{
                    cloudSaveQueued=false;
                    const revisionAtRequest=dataRevision;
                    const payload=buildCurrentCloudPayload(new Date().toISOString());
                    const syncResult=await upsertCloudPayloadSafely(payload,uid);
                    if(!sbUser||sbUser.id!==uid){cloudSaveQueued=false;return;}
                    recordCloudSave(syncResult.savedAt);
                    if(dataRevision!==revisionAtRequest) cloudSaveQueued=true;
                    else if(!syncResult.restaurado){try{adoptMergedCloudPayloadLocally(syncResult.mergedPayload);}catch(e){if(e&&(e.name==='QuotaExceededError'||e.code===22)){avisarSemEspaco(e);semEspacoLocal=true;}else throw e;}}
                }while(cloudSaveQueued&&sbUser&&sbUser.id===uid);
                if(sbUser&&sbUser.id===uid)updateCloudStatus(semEspacoLocal?'Enviado à nuvem; sem espaço neste aparelho':'Sincronizado com a nuvem');
            }catch(error){
                console.warn('Falha na sincronização automática:',error);
                updateCloudStatus('Falha na sincronização automática; dados locais preservados');
            }finally{
                cloudSaveInFlight=false;
                if(cloudSaveQueued&&sbUser&&sbUser.id===uid){cloudSaveQueued=false;scheduleCloudAutoSave();}else if(!sbUser||sbUser.id!==uid){cloudSaveQueued=false;}
            }
        }
        // V10.44: o navegador tem limite de espaço (cerca de 5 MB). Sem este aviso, o salvamento falhava em silêncio.
        let avisoSemEspacoMostrado=false;
        function avisarSemEspaco(err){
            console.warn('Falha ao salvar neste aparelho:',err);
            if(avisoSemEspacoMostrado) return; avisoSemEspacoMostrado=true;
            const cheio=err&&(err.name==='QuotaExceededError'||err.code===22||/quota/i.test(String(err.message||'')));
            showCustomDialog(cheio?'Sem espaço neste aparelho':'Não foi possível salvar neste aparelho',
                (cheio?'O navegador não tem mais espaço para guardar os dados do Planejador. ':'O navegador recusou gravar os dados. ')+
                (sbUser?'Seus lançamentos continuam sendo enviados à nuvem. ':'Entre na sua conta para guardar os lançamentos na nuvem. ')+
                'Exporte um backup em Configurações > Backup e arquivos e, se puder, exclua concursos que não usa mais.','fa-solid fa-triangle-exclamation');
        }
        function saveData() {
            stampChangedRecords();
            const savedAtLocal=new Date().toISOString();
            let salvouLocal=true;
            try{
                localStorage.setItem('tce_go_pro_data',JSON.stringify(userProgress));
                localStorage.setItem('tce_go_pro_sessions',JSON.stringify(studySessions));
                localStorage.setItem('tce_master_edital',JSON.stringify(masterEditalData));
                localStorage.setItem('tce_contests',JSON.stringify(contests));
                localStorage.setItem('tce_active_contest',activeContest);
                localStorage.setItem('tce_contest_data_'+activeContest,JSON.stringify(snapshotParaGravar(buildCurrentSnapshotForStorage(savedAtLocal))));
                recordLocalSave();
            }catch(e){salvouLocal=false;avisarSemEspaco(e);}
            dataRevision++;
            updateCloudStatus(salvouLocal?'Salvamento local realizado':'Não foi possível salvar neste aparelho');
            scheduleCloudAutoSave(); // a nuvem é gravada a partir da memória, então o lançamento não se perde se houver conexão

        }

