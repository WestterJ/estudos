// 09a-restauracao.js — V10.43: versões guardadas na nuvem (backup automático) e restauração pelo próprio app.
// Por que é diferente do Diário: o Estudos SOMA os dados do aparelho com os da nuvem a cada gravação, então uma
// versão antiga voltaria a ser completada pelos aparelhos. A versão restaurada leva a marca "restauradoEm":
// quando a nuvem tem uma marca mais nova que a deste aparelho, o aparelho SUBSTITUI seus dados pelos da nuvem
// (adotarPayloadRestaurado) em vez de somar. Os dois pontos que conferem a marca ficam em 09-sincronizacao.js:
// upsertCloudPayloadSafely (toda gravação) e syncSupabase('download') (toda leitura).
// Funções do banco: dados_versoes_listar('estudos') e dados_versoes_restaurar('estudos', id).

        const RESTAURO_KEY = 'tce_restaurado_em'; // prefixo tce_: entra na cópia por conta (troca de conta) automaticamente
        function marcaLocalRestauro(){ return String(localStorage.getItem(RESTAURO_KEY) || ''); }
        function restauracaoMaisNova(payload){ const r = String((payload && payload.restauradoEm) || ''); return !!r && r > marcaLocalRestauro(); }

        // Troca TODOS os dados deste aparelho pelos do payload (sem somar). Usada ao restaurar aqui e quando
        // outro aparelho restaurou uma versão.
        function adotarPayloadRestaurado(payload){
            if(!payload || typeof payload !== 'object') return;
            const del = (payload.deletedContests && typeof payload.deletedContests === 'object' && !Array.isArray(payload.deletedContests)) ? payload.deletedContests : {};
            // 1) Limpa as cópias por concurso e as marcas de exclusão locais (senão elas filtrariam itens restaurados).
            const remover = [];
            for(let i = 0; i < localStorage.length; i++){
                const k = localStorage.key(i); if(!k) continue;
                if(k.startsWith('tce_contest_data_') || k.startsWith('tce_rechash_') || /^tce_.+_(priority_settings|discipline_settings|suggestion_mode|deleted)$/.test(k)) remover.push(k);
            }
            remover.forEach(k => { try { localStorage.removeItem(k); } catch(e) {} });
            deletedContestMap = { ...del };
            try { localStorage.setItem('tce_deleted_contests', JSON.stringify(deletedContestMap)); } catch(e) {}
            // 2) Concursos e cópias por concurso exatamente como na versão restaurada.
            contests = {};
            Object.entries((payload.contests && typeof payload.contests === 'object') ? payload.contests : {}).forEach(([id, cfg]) => { if(!del[id]) contests[id] = cfg; });
            const snaps = {};
            Object.entries((payload.contestSnapshots && typeof payload.contestSnapshots === 'object') ? payload.contestSnapshots : {}).forEach(([id, s]) => { if(!del[id] && s && typeof s === 'object') snaps[id] = s; });
            const ativoRemoto = payload.activeContest;
            if(ativoRemoto && !del[ativoRemoto] && !snaps[ativoRemoto] && (Array.isArray(payload.masterEditalData) || Array.isArray(payload.userProgress))){
                snaps[ativoRemoto] = { contestName: (payload.contests && payload.contests[ativoRemoto] && payload.contests[ativoRemoto].name) || ativoRemoto,
                    masterEditalData: payload.masterEditalData || [], userProgress: payload.userProgress || payload.masterEditalData || [], studySessions: payload.studySessions || [],
                    prioritySettings: payload.prioritySettings, disciplineSettings: payload.disciplineSettings, suggestionMode: payload.suggestionMode };
            }
            Object.keys(snaps).forEach(id => { if(!contests[id]) contests[id] = { name: snaps[id].contestName || id, board: '', date: '' }; });
            activeContest = (ativoRemoto && contests[ativoRemoto]) ? ativoRemoto : (contests[activeContest] ? activeContest : Object.keys(contests)[0]);
            if(!activeContest){ activeContest = 'concurso-restaurado-' + Date.now(); contests[activeContest] = { name: 'Concurso restaurado', board: '', date: '' }; }
            localStorage.setItem('tce_contests', JSON.stringify(contests));
            localStorage.setItem('tce_active_contest', activeContest);
            persistSnapshotMapToLocal(snaps);
            // 3) Concurso ativo na memória.
            masterEditalData = []; userProgress = []; studySessions = [];
            if(snaps[activeContest]) restoreSnapshotToMemory(snaps[activeContest]);
            localStorage.setItem('tce_go_pro_data', JSON.stringify(userProgress));
            localStorage.setItem('tce_go_pro_sessions', JSON.stringify(studySessions));
            localStorage.setItem('tce_master_edital', JSON.stringify(masterEditalData));
            localStorage.setItem(RESTAURO_KEY, String(payload.restauradoEm || ''));
            try { baselineRecordHashes(true); } catch(_) {}
            try { renderContestSelector(); initCronogramaFilters(); initRegistrationForm(); initEditalFilters(); renderSessionsList(); renderRecentRotation(); renderPriorityDisciplineProgress(); renderDashboard(); renderCustomization(); updateContestHeader(); applyPriorityColors(); }
            catch(error) { console.warn('Não foi possível atualizar algum painel após restaurar:', error); }
        }

        // ---------- Tela "Versões guardadas na nuvem" ----------
        const VERSAO_MOTIVO = { atual: 'Versão atual', periodico: 'Cópia automática', inicial: 'Primeira cópia', encolheu: 'Antes de uma redução grande', antes_restaurar: 'Antes de uma restauração' };
        const VERSAO_ROTULOS = [['masterEditalData', 'tópicos do edital', 'tópico do edital'], ['studySessions', 'sessões de estudo', 'sessão de estudo']];
        let versoesLista = [];
        function versaoQuando(iso){ const d = new Date(iso); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
        function versaoResumo(r, atual){
            return VERSAO_ROTULOS.map(([k, pl, sg]) => {
                const n = Number((r || {})[k] || 0), a = atual ? Number(atual[k] || 0) : null;
                const dif = a === null || n === a ? '' : ` <span class="${n < a ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}">(${n > a ? '+' : ''}${n - a})</span>`;
                return `${n} ${n === 1 ? sg : pl}${dif}`;
            }).join(' · ') + ' <span class="text-slate-500">(concurso ativo)</span>';
        }
        const escV = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

        async function carregarVersoes(){
            const box = document.getElementById('versoes-lista');
            document.getElementById('versoes-box').classList.remove('hidden');
            if(!sbClient || !sbUser){ box.innerHTML = '<p class="text-xs text-slate-500">Entre na sua conta para ver as versões guardadas.</p>'; return; }
            box.innerHTML = '<p class="text-xs text-slate-500">Carregando…</p>';
            const { data, error } = await sbClient.rpc('dados_versoes_listar', { p_app: 'estudos' });
            if(error){ box.innerHTML = `<p class="text-xs text-red-700">Não foi possível carregar: ${escV(error.message)}</p>`; return; }
            versoesLista = data || [];
            const atual = versoesLista.find(v => v.motivo === 'atual');
            const outras = versoesLista.filter(v => v.motivo !== 'atual');
            if(!outras.length){ box.innerHTML = '<p class="text-xs text-slate-500">Ainda não há versões guardadas. A primeira cópia automática aparece depois de algumas horas de uso.</p>'; return; }
            box.innerHTML = (atual ? `<div class="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 px-3 py-2 text-xs"><b class="text-emerald-800 dark:text-emerald-300">${VERSAO_MOTIVO.atual}</b> · ${versaoQuando(atual.guardado_em)}<div class="mt-1">${versaoResumo(atual.resumo)}</div></div>` : '') +
                outras.map(v => `<div class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                    <div class="flex-1"><b>${versaoQuando(v.guardado_em)}</b> · <span class="text-slate-500">${escV(VERSAO_MOTIVO[v.motivo] || v.motivo)}</span><div class="mt-1">${versaoResumo(v.resumo, atual && atual.resumo)}</div></div>
                    <button type="button" data-restaurar="${v.id}" class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 font-semibold">Restaurar</button></div>`).join('');
        }

        async function restaurarVersaoEstudos(id){
            const v = versoesLista.find(x => String(x.id) === String(id)); if(!v) return;
            const ok = await CoreDialog.confirm({ title: 'Restaurar versão',
                message: `Substituir TODOS os seus dados do Estudos (todos os concursos) pela versão de ${versaoQuando(v.guardado_em)}?\n\n${versaoResumo(v.resumo).replace(/<[^>]+>/g, '')}\n\nA versão atual fica guardada nesta lista, e você pode voltar a ela depois. Nos outros aparelhos, a versão restaurada substitui os dados quando o app sincronizar; lançamentos feitos neles depois disso e antes de abrirem o app de novo se perdem.`,
                ok: 'Restaurar', danger: true });
            if(!ok) return;
            try {
                // Envia antes o que ainda não subiu, para a cópia "antes da restauração" ficar completa.
                if(cloudSaveTimer){ clearTimeout(cloudSaveTimer); cloudSaveTimer = null; }
                await syncLatestChangesToCloud();
                for(let i = 0; i < 20 && cloudSaveInFlight; i++) await new Promise(r => setTimeout(r, 250));
                if(cloudSaveInFlight) return showCustomDialog('Aguarde', 'Ainda sincronizando. Tente de novo em alguns segundos.');
                const { data, error } = await sbClient.rpc('dados_versoes_restaurar', { p_app: 'estudos', p_id: Number(id) });
                if(error) throw error;
                // V10.46: o banco já grava a marca junto com a versão; se o relógio deste aparelho estiver adiantado, vale a maior.
                const agora = new Date().toISOString(), doBanco = String((data.data && data.data.restauradoEm) || '');
                adotarPayloadRestaurado({ ...(data.data || {}), restauradoEm: doBanco > agora ? doBanco : agora });
                await syncLatestChangesToCloud(); // grava a marca de restauração na nuvem (a soma de dados iguais não muda nada)
                showCustomDialog('Versão restaurada', 'Seus dados voltaram para a versão escolhida. A versão anterior ficou guardada na lista.', 'fa-solid fa-clock-rotate-left');
                carregarVersoes();
            } catch(err) {
                showCustomDialog('Não foi possível restaurar', String((err && err.message) || err));
            }
        }

        document.addEventListener('click', e => {
            if(e.target.closest('#btn-versoes')) carregarVersoes();
            const b = e.target.closest('#versoes-lista [data-restaurar]'); if(b) restaurarVersaoEstudos(b.dataset.restaurar);
        });
