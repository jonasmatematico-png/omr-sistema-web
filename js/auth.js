// ========================================================================
// 🔐 SEÇÃO: AUTENTICAÇÃO E SESSÃO (auth.js) - VERSÃO BLINDADA
// ========================================================================

function trocarTab(tab) {
    var tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach(function (t) { t.classList.remove('active'); });
    if (tab === 'login') {
        tabs[0].classList.add('active');
        document.getElementById('loginForm').classList.remove('hidden');
        document.getElementById('signupForm').classList.add('hidden');
    } else {
        tabs[1].classList.add('active');
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('signupForm').classList.remove('hidden');
    }
}

function guardarSessao(j) {
    if (j && j.access_token) {
        // Salva a sessão completa no Supabase
        supabase.auth.setSession({
            access_token: j.access_token,
            refresh_token: j.refresh_token
        }).then(() => {
            console.log('✅ Sessão salva no Supabase');
        }).catch(e => {
            console.error('❌ Erro ao salvar sessão:', e);
        });

        // Salva os dados no localStorage
        if (j.user) {
            localStorage.setItem('sb_uid', j.user.id);
            localStorage.setItem('sb_email', j.user.email);
            localStorage.setItem('sb_token', j.access_token);
            localStorage.setItem('sb_refresh', j.refresh_token);
            userEmail = j.user.email;
            token = j.access_token;
            refreshToken = j.refresh_token;
            console.log('✅ ID do usuário salvo:', j.user.id);
            console.log('✅ Email salvo:', j.user.email);
        }
    }
}

async function refrescarSessao() {
    if (!refreshToken) return false;
    try {
        var r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken })
        });
        if (!r.ok) {
            console.warn('⚠️ Refresh token inválido, limpando sessão...');
            limparSessao();
            return false;
        }
        var j = await r.json();
        if (j.access_token) {
            guardarSessao(j);
            return true;
        }
        return false;
    } catch (e) {
        console.error('❌ Erro ao refresh:', e);
        limparSessao();
        return false;
    }
}

function limparSessao() {
    localStorage.removeItem('sb_token');
    localStorage.removeItem('sb_refresh');
    localStorage.removeItem('sb_uid');
    localStorage.removeItem('sb_email');
    token = null;
    refreshToken = null;
    userEmail = null;
    console.log('🧹 Sessão limpa');
}

async function fazerLogin(event) {
    if (event) event.preventDefault();  // ← ESSA LINHA É A SOLUÇÃO!

    var email = document.getElementById('loginEmail').value.trim();
    var password = document.getElementById('loginPassword').value;
    if (!email || !password) { toast('Preencha e-mail e senha', 'error'); return; }
    try {
        var r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', {
            method: 'POST',
            headers: headersCom(null),
            body: JSON.stringify({ email: email, password: password })
        });
        var j = await r.json();
        if (!r.ok) { toast('Erro: ' + msgErro(j), 'error'); return; }
        guardarSessao(j);
        toast('Bem-vindo!', 'success');
        mostrarPrincipal(userEmail);
    } catch (e) { toast('Falha de conexão: ' + e.message, 'error'); }
}

async function criarConta() {
    var email = document.getElementById('signupEmail').value.trim();
    var password = document.getElementById('signupPassword').value;
    if (!email || !password) { toast('Preencha e-mail e senha', 'error'); return; }
    if (password.length < 6) { toast('Senha mínima: 6 caracteres', 'error'); return; }
    try {
        var r = await fetch(SUPABASE_URL + '/auth/v1/signup', {
            method: 'POST',
            headers: headersCom(null),
            body: JSON.stringify({ email: email, password: password })
        });
        var j = await r.json();
        if (!r.ok) { toast('Erro: ' + msgErro(j), 'error'); return; }
        if (j.access_token) {
            guardarSessao(j);
            toast('Conta criada e logada!', 'success');
            mostrarPrincipal(userEmail);
        } else {
            toast('Conta criada! Verifique seu e-mail.', 'info');
        }
    } catch (e) { toast('Falha de conexão: ' + e.message, 'error'); }
}

function sair(event) {
    if (event) event.preventDefault();
    limparSessao();
    supabase.auth.signOut().then(() => {
        location.reload();
    }).catch(() => {
        location.reload();
    });
}

async function mostrarPrincipal(email) {
    const emailFinal = (email && email !== 'undefined' && email.trim() !== '')
        ? email
        : (localStorage.getItem('sb_email') || 'desconhecido');

    console.log("📧 Email detectado para sessão:", emailFinal);

    document.getElementById('authScreen').classList.add('hidden');
    document.getElementById('mainScreen').classList.remove('hidden');
    document.getElementById('userEmail').textContent = emailFinal;
    document.getElementById('userAvatar').textContent = emailFinal.charAt(0).toUpperCase();

    let modulosAtivos = [];

    try {
        const response = await fetch(`${API_BASE_URL}/api/perfil?email=${encodeURIComponent(emailFinal)}`);
        if (response.ok) {
            const resultado = await response.json();
            if (resultado.sucesso && resultado.perfil && resultado.perfil.modulos_ativos) {
                modulosAtivos = resultado.perfil.modulos_ativos;
            }
        } else {
            console.warn("⚠️ Backend retornou erro. Usando fallback.");
            modulosAtivos = ['ia_geral'];
        }
    } catch (e) {
        console.error("Erro na comunicação com o backend de perfil:", e);
        modulosAtivos = ['ia_geral'];
    }

    aplicarPermissoesNoMenu(modulosAtivos, emailFinal);
    navegarPara('view-dashboard', document.querySelector('.menu-item'));
    novoForm();
    carregarProvas();
    carregarSelectsQR();
    carregarTurmasDiagnostico();
    carregarSelectsPlanilha();
    carregarSelectsCorretor();
    carregarProvasObj();
    carregarSelectsDiagnosticoDireto();
}

function aplicarPermissoesNoMenu(modulosRaw, emailUsuario) {
    console.log("🔍 DEBUG - Email final:", emailUsuario);
    console.log("🔍 DEBUG - Módulos recebidos:", modulosRaw);

    const emailGestorMaster = 'jonasmatematico@yahoo.com.br';
    if (emailUsuario && emailUsuario.toLowerCase().trim() === emailGestorMaster.toLowerCase().trim()) {
        console.log("🔓 MODO GESTOR MASTER ATIVADO! Acesso total garantido.");
        const fabIa = document.querySelector('.fab-ia');
        if (fabIa) fabIa.style.display = 'flex';
        return;
    }

    let modulos = [];
    if (Array.isArray(modulosRaw)) {
        modulos = modulosRaw;
    } else if (typeof modulosRaw === 'string') {
        modulos = modulosRaw.replace(/[{}]/g, '').split(',').map(s => s.trim().toLowerCase());
    }
    window.modulosAtivos = modulos;  // 🎯 Define variável global para o patch v6 ler
    localStorage.setItem('modulos', JSON.stringify(modulos));  // 🎯 Salva no localStorage

    if (modulos.includes('admin') || modulos.includes('todos')) {
        console.log("🔓 MODO ADMIN/TODOS ATIVADO!");
        return;
    }

    localStorage.setItem('modulos', JSON.stringify(modulos));  // 🎯 SALVA para o patch v6 ler

    const itensMenu = document.querySelectorAll('.menu-item[data-modulo]');
    itensMenu.forEach(item => {
        const moduloDoBotao = item.getAttribute('data-modulo').toLowerCase();
        if (!modulos.includes(moduloDoBotao)) {
            item.style.display = 'none';
        }
    });

    const fabIa = document.querySelector('.fab-ia');
    if (fabIa && !modulos.includes('ia_geral') && !modulos.includes('ia')) {
        fabIa.style.display = 'none';
    }
}

async function carregarSelectsDiagnosticoDireto() {
    const selProva = document.getElementById('selectAvaliacao');
    if (selProva) {
        try {
            const professorId = getUsuarioLogadoId();
            if (!professorId) {
                selProva.innerHTML = '<option value="">Erro: usuário não identificado</option>';
                return;
            }

            const { data: provas, error } = await supabase
                .from('avaliacoes')
                .select('id, nome')
                .eq('professor_id', professorId)
                .order('id', { ascending: false });
            selProva.innerHTML = '<option value="">-- Escolha uma prova --</option>';
            if (!error && provas) {
                provas.forEach(av => { selProva.innerHTML += `<option value="${av.id}">${av.nome}</option>`; });
            }
        } catch (e) {
            console.error("Erro ao carregar provas:", e);
        }
    }

    const selTurma = document.getElementById('selectTurma');
    if (selTurma) {
        selTurma.innerHTML = '<option value="">⏳ Carregando turmas...</option>';

        const emailLogado = localStorage.getItem('sb_email') || userEmail;
        const BACKEND_URL = "https://omr-backend-laboratorio.onrender.com";
        const url = `${BACKEND_URL}/api/turmas?email=${encodeURIComponent(emailLogado)}`;

        console.log("🔍 Tentando buscar turmas em:", url);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
            const response = await fetch(url, { signal: controller.signal });
            clearTimeout(timeoutId);

            if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);

            const resultado = await response.json();

            selTurma.innerHTML = '<option value="">Todas as turmas liberadas</option>';

            if (resultado.sucesso && resultado.turmas && resultado.turmas.length > 0) {
                resultado.turmas.forEach(turma => {
                    selTurma.innerHTML += `<option value="${turma.id}">${turma.nome}</option>`;
                });
                console.log(`✅ Carregadas ${resultado.turmas.length} turmas para ${emailLogado}`);
            } else {
                selTurma.innerHTML = '<option value="">⚠️ Nenhuma turma liberada para este perfil</option>';
            }
        } catch (e) {
            clearTimeout(timeoutId);
            console.error("❌ Erro ao buscar turmas no backend:", e);
            selTurma.innerHTML = '<option value="">❌ Erro de conexão (Tente recarregar a página)</option>';
        }
    }
}

// ========================================================================
// 🚀 INICIALIZAÇÃO AUTOMÁTICA (VERSÃO BLINDADA)
// ========================================================================
(async function () {
    // Lê tokens do localStorage
    token = localStorage.getItem('sb_token');
    refreshToken = localStorage.getItem('sb_refresh');
    userEmail = localStorage.getItem('sb_email');

    console.log('🔍 [INIT] Token existe?', !!token);
    console.log('🔍 [INIT] Refresh existe?', !!refreshToken);
    console.log('🔍 [INIT] Email:', userEmail);

    if (token && userEmail) {
        try {
            // Tenta restaurar a sessão
            const { data, error } = await supabase.auth.setSession({
                access_token: token,
                refresh_token: refreshToken
            });

            if (error) {
                console.warn('⚠️ Sessão inválida:', error.message);
                console.log('🧹 Limpando sessão corrompida...');
                limparSessao();
                // Mostra tela de login
                document.getElementById('authScreen').classList.remove('hidden');
                document.getElementById('mainScreen').classList.add('hidden');
                return;
            }

            console.log('✅ Sessão restaurada no cliente Supabase');
            mostrarPrincipal(userEmail);
        } catch (e) {
            console.error('❌ Erro ao restaurar sessão:', e);
            limparSessao();
            document.getElementById('authScreen').classList.remove('hidden');
            document.getElementById('mainScreen').classList.add('hidden');
        }
    } else {
        console.log('ℹ️ Nenhuma sessão ativa, mostrando login');
        document.getElementById('authScreen').classList.remove('hidden');
        document.getElementById('mainScreen').classList.add('hidden');
    }
})();

// Define Dashboard como view inicial
localStorage.setItem('view_inicial', 'view-dashboard');
// ✅ CORRETO (espera o main.js carregar)
setTimeout(() => {
    if (typeof navegarPara === 'function') {
        navegarPara('view-dashboard');
    } else {
        console.warn('⚠️ [AUTH] navegarPara não disponível, tentando de novo...');
        setTimeout(() => {
            if (typeof navegarPara === 'function') navegarPara('view-dashboard');
        }, 1000);
    }
}, 500);