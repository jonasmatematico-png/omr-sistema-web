// ========================================================================
// 🔐 PEGAR ID DO USUÁRIO LOGADO (do localStorage)
// ========================================================================
function getUsuarioLogadoId() {
    const uid = localStorage.getItem('sb_uid');
    if (!uid) {
        console.error('❌ ID do usuário não encontrado no localStorage');
        return null;
    }
    console.log('✅ ID do professor logado:', uid);
    return uid;  // ← SEMPRE retorna o ID, mesmo para o gestor
}

// ========================================================================
// 📝 PROVAS ABERTAS
// ========================================================================
function novaQuestao() {
    return { 
        enunciado: '', 
        resposta: '', 
        valor: '2', 
        imagemUrl: null, // 🆕 Campo para imagem
        file: null, 
        descritor: '', 
        habilidade: '' 
    };
}

function novoForm() {
    editandoId = null;
    document.getElementById('nomeProva').value = '';
    document.getElementById('bimestre').value = '3';
    document.getElementById('disciplina').value = 'Matemática';
    document.getElementById('peso').value = '1';
    document.getElementById('bannerEdicao').classList.add('hidden');
    document.getElementById('btnSalvar').textContent = '💾 SALVAR PROVA ABERTA';
    questoes = [novaQuestao()];
    renderizarQuestoes();
}

function adicionarQuestao() { questoes.push(novaQuestao()); renderizarQuestoes(); }
function removerQuestao(i) { if (questoes.length > 1) { questoes.splice(i, 1); renderizarQuestoes(); } }
function atualizarQuestao(i, campo, valor) { questoes[i][campo] = valor; }

function anexarImagem(i, input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        
        // Valida se é uma imagem
        if (!file.type.startsWith('image/')) {
            toast('❌ Selecione apenas arquivos de imagem!', 'error');
            return;
        }
        
        // Valida tamanho (máximo 5MB)
        if (file.size > 5 * 1024 * 1024) {
            toast('❌ Imagem muito grande! Máximo 5MB.', 'error');
            return;
        }
        
        // Guarda o arquivo na memória
        questoes[i].file = file;
        
        // 🆕 CONVERTE PARA BASE64 IMEDIATAMENTE
        const reader = new FileReader();
        reader.onload = function(e) {
            questoes[i].imagemBase64 = e.target.result; // Base64 completo (data:image/...)
            questoes[i].imagemUrl = e.target.result; // Preview usa o mesmo base64
            renderizarQuestoes();
            toast('✅ Imagem carregada!', 'success');
        };
        reader.readAsDataURL(file);
    }
}

function removerImagem(i) { questoes[i].file = null; questoes[i].imagemUrl = null; renderizarQuestoes(); }
function cancelarEdicao() { novoForm(); }

function renderizarQuestoes() {
    document.getElementById('totalQuestoes').textContent = questoes.length;
    document.getElementById('questoesContainer').innerHTML = questoes.map(function (q, i) {
        var statusImg = '';
        if (q.file) {
            statusImg = '📎 Nova imagem: ' + q.file.name + ' <button class="btn btn-sm btn-danger" onclick="removerImagem(' + i + ')">❌ Cancelar</button>';
        } else if (q.imagemUrl) {
            statusImg = '<div style="margin-top:8px;"><img src="' + q.imagemUrl + '" style="max-width:200px; max-height:150px; border:1px solid #ddd; border-radius:4px;"><br><button class="btn btn-sm btn-danger" onclick="removerImagem(' + i + ')" style="margin-top:4px;">🗑️ Remover imagem</button></div>';
        } else {
            statusImg = '<small style="color:#999;">Sem imagem (opcional)</small>';
        }
        
        return '<div class="questao-card">' +
            '<div class="questao-header"><div style="display:flex;align-items:center;gap:8px;"><div class="questao-num">' + (i + 1) + '</div><strong>Questão ' + (i + 1) + '</strong></div>' +
            '<button class="remove-btn" onclick="removerQuestao(' + i + ')">🗑️</button></div>' +
            '<div class="form-group"><label>Enunciado</label><textarea rows="3" onchange="atualizarQuestao(' + i + ', \'enunciado\', this.value)">' + escaparHTML(q.enunciado) + '</textarea></div>' +
            '<div class="form-group"><label>🖼️ Imagem da questão (opcional)</label><input type="file" accept="image/*" onchange="anexarImagem(' + i + ', this)"><div class="img-status">' + statusImg + '</div></div>' +
            '<div class="form-group"><label>Resposta esperada / critério</label><textarea rows="3" onchange="atualizarQuestao(' + i + ', \'resposta\', this.value)">' + q.resposta + '</textarea></div>' +
            '<div class="form-row" style="grid-template-columns: 1fr 1fr 1fr;">' +
            '<div class="form-group" style="margin:0;"><label>Valor</label><input type="number" step="0.1" value="' + q.valor + '" onchange="atualizarQuestao(' + i + ', \'valor\', this.value)"></div>' +
            '<div class="form-group" style="margin:0;"><label>Descritor (SAEB)</label><input type="text" value="' + (q.descritor || '') + '" onchange="atualizarQuestao(' + i + ', \'descritor\', this.value)" placeholder="Ex: D25"></div>' +
            '<div class="form-group" style="margin:0;"><label>Habilidade (BNCC)</label><input type="text" value="' + (q.habilidade || '') + '" onchange="atualizarQuestao(' + i + ', \'habilidade\', this.value)" placeholder="Ex: EF05MA01"></div>' +
            '</div>' +
            '</div>';
    }).join('');
}

function abrirModalColar() { document.getElementById('modalColar').classList.add('active'); document.getElementById('textareaColar').value = ''; }

function colarDoWord() {
    var texto = document.getElementById('textareaColar').value;
    if (!texto.trim()) { toast('Cole o texto primeiro', 'error'); return; }
    var novas = [];
    // ✅ CORREÇÃO: Uso correto de \n para quebra de linha
    texto.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l; }).forEach(function (linha) {
        var m = linha.match(/^(\d+)\s*[).\-]\s*(.*)/);
        if (m) {
            var partes = (m[2] || '').split('|').map(function (p) { return p.trim(); });
            var q = novaQuestao();
            q.enunciado = partes[0] || '';
            q.resposta = partes[1] || '';
            q.valor = partes[2] ? String(parseFloat(partes[2].replace(',', '.')) || 2) : '2';
            novas.push(q);
        } else if (novas.length > 0) { 
            novas[novas.length - 1].enunciado += '\n' + linha; 
        }
    });
    if (novas.length === 0) { toast('Use o formato "1) enunciado | critério | valor"', 'error'); return; }
    questoes = novas;
    renderizarQuestoes();
    fecharModal('modalColar');
    toast(novas.length + ' questão(ões) importada(s)!', 'success');
}

async function salvarProva() {
    var nome = document.getElementById('nomeProva').value.trim();
    var bimestre = parseInt(document.getElementById('bimestre').value);
    var peso = parseFloat(document.getElementById('peso').value) || 1;
    var disciplina = document.getElementById('disciplina').value;
    
    if (!nome) { toast('Dê um nome para a prova!', 'error'); return; }
    if (questoes.length === 0) { toast('Adicione ao menos uma questão!', 'error'); return; }
    
    for (var i = 0; i < questoes.length; i++) {
        if (!questoes[i].enunciado || questoes[i].enunciado.trim() === '') {
            toast('Questão ' + (i + 1) + ' sem enunciado!', 'error'); return;
        }
    }
    
    // 🔐 PEGA O ID DO PROFESSOR LOGADO
    const professorId = await getUsuarioLogadoId();
    if (!professorId) { toast('Erro: usuário não identificado!', 'error'); return; }
    
   try {
        // FAZ UPLOAD DAS IMAGENS ANTES DE SALVAR
        for (var k = 0; k < questoes.length; k++) {
            if (questoes[k].file) {
                toast('📤 Enviando imagem da questão ' + (k + 1) + '...', 'info');
                const urlImagem = await uploadImagem(questoes[k].file);
                
                if (urlImagem) {
                    questoes[k].imagemUrl = urlImagem;
                    questoes[k].file = null;
                }
            }
        }
        
        var idAval;
        if (editandoId) {
            var ru = await sbFetch('PATCH', '/rest/v1/avaliacoes?id=eq.' + editandoId, {
                nome: nome, bimestre: bimestre, peso_media: peso, 
                numero_questoes: questoes.length, disciplina: disciplina
                // professor_id NÃO muda na edição
            });
            if (!ru.ok) { toast('Erro ao atualizar: ' + msgErro(await ru.json()), 'error'); return; }
            await sbFetch('DELETE', '/rest/v1/' + COLUNAS.ABERTAS.tabela + '?id_avaliacao=eq.' + editandoId);
            idAval = editandoId;
        } else {
            // ✅ AQUI ESTÁ A MUDANÇA: adiciona professor_id
            var r1 = await sbFetch('POST', '/rest/v1/avaliacoes', {
                nome: nome, 
                data_prova: new Date().toISOString().split('T')[0], 
                numero_questoes: questoes.length,
                bimestre: bimestre, 
                peso_media: peso, 
                disciplina: disciplina, 
                modo_correcao: 'aberta', 
                tipo: 'Prova Aberta',
                professor_id: professorId  // 🔐 NOVO CAMPO!
            }, 'return=representation');
            if (!r1.ok) { toast('Erro ao criar prova: ' + msgErro(await r1.json()), 'error'); return; }
            idAval = (await r1.json())[0].id;
        }
        
        var linhas = questoes.map(function (q, idx) { return prepararQuestaoParaSalvar('aberta', idAval, q, idx + 1); });
        var r2 = await sbFetch('POST', '/rest/v1/' + COLUNAS.ABERTAS.tabela, linhas);
        if (!r2.ok) { toast('Erro ao salvar questões: ' + msgErro(await r2.json()), 'error'); return; }
        
        toast('✅ Prova salva com ' + questoes.length + ' questão(ões)!', 'success');
        novoForm();
        carregarProvas();
        
    } catch (e) { 
        toast('Falha: ' + e.message, 'error'); 
    }
}

async function carregarProvas() {
    var lista = document.getElementById('provasLista');
    lista.innerHTML = '<div class="loading">Carregando...</div>';
    
    const professorId = getUsuarioLogadoId();
    
    try {
        let query = '/rest/v1/avaliacoes?modo_correcao=eq.aberta&select=id,nome,bimestre,numero_questoes,data_prova,tipo&order=id.desc';
        
        // Só filtra se NÃO for o gestor
        if (professorId) {
            query += '&professor_id=eq.' + professorId;
        }
        var r = await sbFetch('GET', '/rest/v1/avaliacoes?modo_correcao=eq.aberta&professor_id=eq.' + professorId + '&select=id,nome,bimestre,numero_questoes,data_prova,tipo&order=id.desc');
        if (!r.ok) { lista.innerHTML = '<p style="color:#dc3545;text-align:center;padding:20px;">Erro ao carregar provas.</p>'; return; }
        var data = await r.json();
        if (!data || data.length === 0) { lista.innerHTML = '<p style="color:#888;text-align:center;padding:20px;">Nenhuma prova cadastrada ainda.</p>'; return; }
        lista.innerHTML = data.map(function (p) {
            var tipoDisplay = p.tipo ? ` • <span style="color:#008080; font-weight:bold;">${p.tipo}</span>` : '';
            return '<div class="prova-item"><div class="prova-item-info"><strong>' + p.nome + '</strong><div class="prova-item-meta">' + p.numero_questoes + ' questões • ' + p.bimestre + 'º bimestre • ' + p.data_prova + tipoDisplay + '</div></div>' +
                '<div style="display:flex;gap:6px;"><button class="btn btn-primary btn-sm" onclick="mostrarQR(' + p.id + ', \'' + String(p.nome).replace(/'/g, '') + '\')">🔲</button>' +
                '<button class="btn btn-warn btn-sm" onclick="editarProva(' + p.id + ')">✏️</button><button class="btn btn-danger btn-sm" onclick="excluirProva(' + p.id + ')">🗑️</button></div></div>';
        }).join('');
    } catch (e) { lista.innerHTML = '<p style="color:#dc3545;text-align:center;padding:20px;">Falha de conexão.</p>'; }
}

async function editarProva(id) {
    try {
        var r1 = await sbFetch('GET', '/rest/v1/avaliacoes?id=eq.' + id + '&select=*');
        var a = (await r1.json())[0];
        var qs = await buscarQuestoes('aberta', id);
        document.getElementById('nomeProva').value = a.nome || '';
        document.getElementById('bimestre').value = String(a.bimestre || '3');
        document.getElementById('peso').value = String(a.peso_media || '1');
        document.getElementById('disciplina').value = a.disciplina || 'Matemática';
        questoes = qs.map(function (q) {
    return {
        enunciado: q.enunciado || '', 
        resposta: q.resposta_esperada || '', 
        valor: String(q.valor || '2'),
        imagemUrl: q.imagem_url || null,
        file: null, 
        descritor: q.descritor || '', 
        habilidade: q.habilidade || ''
    };
});
        if (questoes.length === 0) questoes = [novaQuestao()];
        editandoId = id;
        document.getElementById('bannerEdicao').classList.remove('hidden');
        document.getElementById('bannerTexto').textContent = '✏️ Editando: ' + a.nome;
        document.getElementById('btnSalvar').textContent = '💾 SALVAR ALTERAÇÕES';
        renderizarQuestoes();
        navegarPara('view-provas', document.querySelector('.menu-item'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { toast('Erro ao carregar prova: ' + e.message, 'error'); }
}

async function excluirProva(id) {
    if (!confirm('Excluir esta prova? Todas as questões serão apagadas.')) return;
    try {
        await sbFetch('DELETE', '/rest/v1/' + COLUNAS.ABERTAS.tabela + '?id_avaliacao=eq.' + id);
        await sbFetch('DELETE', '/rest/v1/avaliacoes?id=eq.' + id);
        toast('Prova excluída!', 'success');
        carregarProvas();
    } catch (e) { toast('Erro: ' + e.message, 'error'); }
}

// ========================================================================
// 📝 PROVAS OBJETIVAS
// ========================================================================
function novaQuestaoObj() {
    return { enunciado: '', alt_a: '', alt_b: '', alt_c: '', alt_d: '', alt_e: '', gabarito: 'A', valor: '1', descritor: '', habilidade: '' };
}

function novoFormObj() {
    editandoIdObj = null;
    document.getElementById('nomeProvaObj').value = '';
    document.getElementById('bimestreObj').value = '3';
    document.getElementById('disciplinaObj').value = 'Matemática';
    document.getElementById('pesoObj').value = '1';
    document.getElementById('qtdAlternativasObj').value = '4';
    document.getElementById('bannerEdicaoObj').classList.add('hidden');
    document.getElementById('btnSalvarObj').textContent = '💾 SALVAR PROVA OBJETIVA';
    questoesObj = [novaQuestaoObj()];
    renderizarQuestoesObj();
}

function adicionarQuestaoObj() { questoesObj.push(novaQuestaoObj()); renderizarQuestoesObj(); }
function removerQuestaoObj(i) { if (questoesObj.length > 1) { questoesObj.splice(i, 1); renderizarQuestoesObj(); } }
function atualizarQuestaoObj(i, campo, valor) { questoesObj[i][campo] = valor; }
function cancelarEdicaoObj() { novoFormObj(); }

function renderizarQuestoesObj() {
    var qtdAlt = parseInt(document.getElementById('qtdAlternativasObj').value) || 4;
    document.getElementById('totalQuestoesObj').textContent = questoesObj.length;
    document.getElementById('questoesObjContainer').innerHTML = questoesObj.map(function (q, i) {
        var html = '<div class="questao-card" style="border-left: 4px solid #6f42c1;">';
        html += '<div class="questao-header"><div style="display:flex;align-items:center;gap:8px;"><div class="questao-num" style="background:#6f42c1;">' + (i + 1) + '</div><strong>Questão ' + (i + 1) + '</strong></div>';
        html += '<button class="remove-btn" onclick="removerQuestaoObj(' + i + ')">🗑️</button></div>';
        html += '<div class="form-group"><label>Enunciado da Questão</label><textarea rows="3" onchange="atualizarQuestaoObj(' + i + ', \'enunciado\', this.value)">' + escaparHTML(q.enunciado) + '</textarea></div>';
        var letras = ['A', 'B', 'C', 'D', 'E'];
        for(var j=0; j < qtdAlt; j++) {
            var letra = letras[j];
            var campo = 'alt_' + letra.toLowerCase();
            var checked = q.gabarito === letra ? 'checked' : '';
            html += '<div style="display:flex; gap:8px; align-items:center; margin-bottom:8px;">';
            html += '<input type="radio" name="gab_' + i + '" value="' + letra + '" ' + checked + ' onchange="atualizarQuestaoObj(' + i + ', \'gabarito\', \'' + letra + '\')" style="width:auto; accent-color:#28a745;">';
            html += '<strong style="color:#6f42c1; width:20px;">' + letra + ')</strong>';
            html += '<input type="text" placeholder="Alternativa ' + letra + '" value="' + (q[campo] || '') + '" onchange="atualizarQuestaoObj(' + i + ', \'' + campo + '\', this.value)" style="flex:1;">';
            html += '</div>';
        }
        html += '<div class="form-row" style="grid-template-columns: 1fr 1fr 1fr; margin-top:12px;">';
        html += '<div class="form-group" style="margin:0;"><label>Valor</label><input type="number" step="0.1" value="' + q.valor + '" onchange="atualizarQuestaoObj(' + i + ', \'valor\', this.value)"></div>';
        html += '<div class="form-group" style="margin:0;"><label>Descritor (SAEB)</label><input type="text" value="' + (q.descritor || '') + '" onchange="atualizarQuestaoObj(' + i + ', \'descritor\', this.value)" placeholder="Ex: D25"></div>';
        html += '<div class="form-group" style="margin:0;"><label>Habilidade (BNCC)</label><input type="text" value="' + (q.habilidade || '') + '" onchange="atualizarQuestaoObj(' + i + ', \'habilidade\', this.value)" placeholder="Ex: EF05MA01"></div>';
        html += '</div></div>';
        return html;
    }).join('');
}

async function salvarProvaObjetiva() {
    var nome = document.getElementById('nomeProvaObj').value.trim();
    var bimestre = parseInt(document.getElementById('bimestreObj').value);
    var peso = parseFloat(document.getElementById('pesoObj').value) || 1;
    var disciplina = document.getElementById('disciplinaObj').value;
    if (!nome) { toast('Dê um nome para a prova!', 'error'); return; }
    if (questoesObj.length === 0) { toast('Adicione ao menos uma questão!', 'error'); return; }
    for (var i = 0; i < questoesObj.length; i++) {
        if (!questoesObj[i].enunciado || questoesObj[i].enunciado.trim() === '') {
            toast('Questão ' + (i + 1) + ' sem enunciado!', 'error'); return;
        }
    const professorId = await getUsuarioLogadoId();
    if (!professorId) { toast('Erro: usuário não identificado!', 'error'); return; }
    }
    try {
        var idAval;
        if (editandoIdObj) {
            await sbFetch('PATCH', '/rest/v1/avaliacoes?id=eq.' + editandoIdObj, {
                nome: nome, bimestre: bimestre, peso_media: peso, numero_questoes: questoesObj.length, disciplina: disciplina
            });
            await sbFetch('DELETE', '/rest/v1/' + COLUNAS.OBJETIVAS.tabela + '?id_avaliacao=eq.' + editandoIdObj);
            idAval = editandoIdObj;
        } else {
            var r1 = await sbFetch('POST', '/rest/v1/avaliacoes', {
                nome: nome, data_prova: new Date().toISOString().split('T')[0], numero_questoes: questoesObj.length,
                bimestre: bimestre, peso_media: peso, disciplina: disciplina, 
                modo_correcao: 'objetiva', tipo: 'Prova Objetiva'
                , professor_id: professorId
            }, 'return=representation');
            if (!r1.ok) { toast('Erro ao criar prova: ' + msgErro(await r1.json()), 'error'); return; }
            idAval = (await r1.json())[0].id;
        }
        var linhas = questoesObj.map(function (q, idx) { return prepararQuestaoParaSalvar('objetiva', idAval, q, idx + 1); });
        var r2 = await sbFetch('POST', '/rest/v1/' + COLUNAS.OBJETIVAS.tabela, linhas);
        if (!r2.ok) { toast('Erro ao salvar questões: ' + msgErro(await r2.json()), 'error'); return; }
        toast('✅ Prova Objetiva salva com sucesso!', 'success');
        novoFormObj();
        carregarProvasObj();
    } catch (e) { toast('Falha: ' + e.message, 'error'); }
}

async function carregarProvasObj() {
    var lista = document.getElementById('provasObjLista');
    lista.innerHTML = '<div class="loading">Carregando...</div>';
    
    const professorId = getUsuarioLogadoId();
    if (!professorId) { 
        lista.innerHTML = '<p style="color:#dc3545;text-align:center;padding:20px;">Erro: usuário não identificado.</p>'; 
        return; 
    }
    
    try {
        var r = await sbFetch('GET', '/rest/v1/avaliacoes?modo_correcao=in.(objetiva,omr)&professor_id=eq.' + professorId + '&select=id,nome,bimestre,numero_questoes,data_prova,tipo&order=id.desc');
        if (!r.ok) { lista.innerHTML = '<p style="color:#dc3545;text-align:center;padding:20px;">Erro ao carregar.</p>'; return; }
        var data = await r.json();
        if (!data || data.length === 0) { lista.innerHTML = '<p style="color:#888;text-align:center;padding:20px;">Nenhuma prova objetiva cadastrada.</p>'; return; }
        lista.innerHTML = data.map(function (p) {
            var tipoDisplay = p.tipo ? ` • <span style="color:#6f42c1; font-weight:bold;">${p.tipo}</span>` : '';
            return '<div class="prova-item"><div class="prova-item-info"><strong>' + p.nome + '</strong><div class="prova-item-meta">' + p.numero_questoes + ' questões • ' + p.bimestre + 'º bimestre' + tipoDisplay + '</div></div>' +
                '<div style="display:flex;gap:6px;">' +
                '<button class="btn btn-primary btn-sm" onclick="imprimirGabaritoObj(' + p.id + ')">🖨️ Gabarito</button>' +
                '<button class="btn btn-warn btn-sm" onclick="editarProvaObj(' + p.id + ')">✏️ Editar</button>' +
                '<button class="btn btn-danger btn-sm" onclick="excluirProvaObj(' + p.id + ')">🗑️</button>' +
                '</div></div>';
        }).join('');
    } catch (e) { lista.innerHTML = '<p style="color:#dc3545;text-align:center;padding:20px;">Falha de conexão.</p>'; }
}

async function editarProvaObj(id) {
    try {
        var r1 = await sbFetch('GET', '/rest/v1/avaliacoes?id=eq.' + id + '&select=*');
        var a = (await r1.json())[0];
        var qs = await buscarQuestoes('objetiva', id);
        document.getElementById('nomeProvaObj').value = a.nome || '';
        document.getElementById('bimestreObj').value = String(a.bimestre || '3');
        document.getElementById('pesoObj').value = String(a.peso_media || '1');
        document.getElementById('disciplinaObj').value = a.disciplina || 'Matemática';
        questoesObj = qs.map(function (q) {
            return {
                enunciado: q.enunciado || '', alt_a: q.alternativa_a || '', alt_b: q.alternativa_b || '', alt_c: q.alternativa_c || '',
                alt_d: q.alternativa_d || '', alt_e: q.alternativa_e || '', gabarito: q.gabarito || 'A', valor: String(q.valor || '1'),
                descritor: q[COLUNAS.OBJETIVAS.descritor] || '', habilidade: q[COLUNAS.OBJETIVAS.habilidade] || ''
            };
        });
        if (questoesObj.length === 0) questoesObj = [novaQuestaoObj()];
        editandoIdObj = id;
        document.getElementById('bannerEdicaoObj').classList.remove('hidden');
        document.getElementById('bannerTextoObj').textContent = '✏️ Editando: ' + a.nome;
        document.getElementById('btnSalvarObj').textContent = '💾 SALVAR ALTERAÇÕES';
        renderizarQuestoesObj();
        navegarPara('view-objetivas', document.querySelectorAll('.menu-item')[1]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { toast('Erro ao carregar: ' + e.message, 'error'); }
}

async function excluirProvaObj(id) {
    if (!confirm('Excluir esta prova objetiva?')) return;
    try {
        await sbFetch('DELETE', '/rest/v1/' + COLUNAS.OBJETIVAS.tabela + '?id_avaliacao=eq.' + id);
        await sbFetch('DELETE', '/rest/v1/avaliacoes?id=eq.' + id);
        toast('Prova excluída!', 'success');
        carregarProvasObj();
    } catch (e) { toast('Erro: ' + e.message, 'error'); }
}

function imprimirGabaritoObj(id) {
    window.open('correcao-objetiva.html?prova=' + id, '_blank');
}

// ========================================================================
// 📄 FUNÇÕES AUXILIARES DE MONTAGEM DO PDF (QUE ESTAVAM FALTANDO)
// ========================================================================

// 1. Pega os dados da prova dissertativa atual
function pegarDadosProvaAtual() {
    const nomeProva = document.getElementById('nomeProva').value || 'Prova Sem Nome';
    const bimestre = document.getElementById('bimestre').value;
    const disciplina = document.getElementById('disciplina').value || 'Matemática';
    const peso = document.getElementById('peso').value || '1';
    
    const questoesContainer = document.getElementById('questoesContainer');
    const questoesDivs = questoesContainer.querySelectorAll('.questao-card');
    
    if (questoesDivs.length === 0) {
        return { nome: nomeProva, bimestre: bimestre, disciplina: disciplina, peso: peso, questoes: [] };
    }
    
    const questoes = [];
    questoesDivs.forEach((div, index) => {
        const textareas = div.querySelectorAll('textarea');
        let enunciado = textareas.length >= 1 ? (textareas[0].value || '') : '';
        let resposta = textareas.length >= 2 ? (textareas[1].value || '') : '';
        
        if (!resposta) {
            const inputResposta = div.querySelector('input[type="text"]');
            if (inputResposta) resposta = inputResposta.value || '';
        }
        
        let valor = '1';
        const inputValor = div.querySelector('input[type="number"]');
        if (inputValor) valor = inputValor.value || '1';
        
        questoes.push({ numero: index + 1, enunciado: enunciado, resposta: resposta, valor: valor });
    });
    
    return { nome: nomeProva, bimestre: bimestre, disciplina: disciplina, peso: peso, questoes: questoes };
}

// 2. Monta o cabeçalho da versão do aluno (Dissertativa)
function montarCabecalhoAluno(dadosProva) {
    const emailProfessor = localStorage.getItem('sb_email') || '____________________';
    return `
    <div style="font-family: 'Times New Roman', serif; padding: 20px; color: #000;">
        <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 15px;">
            <h2 style="margin: 0; font-size: 16px; letter-spacing: 1px;">${SECRETARIA_PDF}</h2>
            <h3 style="margin: 5px 0; font-size: 15px; font-weight: bold;">${NOME_ESCOLA_PDF}</h3>
            <p style="margin: 8px 0 0 0; font-size: 14px;"><strong>AVALIAÇÃO ${dadosProva.bimestre}º BIMESTRE - ${dadosProva.nome.toUpperCase()}</strong></p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 13px;">
            <tr>
                <td style="padding: 6px; border: 1px solid #000; width: 60%;"><strong>Professor(a):</strong> ${emailProfessor}</td>
                <td style="padding: 6px; border: 1px solid #000; width: 40%;"><strong>Disciplina:</strong> ${dadosProva.disciplina}</td>
            </tr>
            <tr>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Nome Completo do Aluno(a):</strong> _________________________________________________</td>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Ano/Turma:</strong> _________</td>
            </tr>
            <tr>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Nº de Chamada:</strong> _________</td>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Data:</strong> ___/___/______</td>
            </tr>
        </table>
        <div style="background: #f9f9f9; border: 1px solid #ccc; padding: 8px; margin-bottom: 15px; font-size: 12px;">
            <strong>📌 INSTRUÇÕES:</strong>
            <ul style="margin: 5px 0 0 0; padding-left: 20px;">
                <li>Leia atentamente cada questão antes de responder.</li>
                <li>Responda com letra legível e caneta azul ou preta.</li>
                <li>Valor total da prova: <strong>${dadosProva.questoes.reduce((acc, q) => acc + parseFloat(q.valor || 0), 0).toFixed(1)} pontos</strong></li>
            </ul>
        </div>
    `;
}

// 3. Monta o cabeçalho do gabarito do professor (Dissertativa)
function montarCabecalhoProfessor(dadosProva) {
    const emailProfessor = localStorage.getItem('sb_email') || '____________________';
    const dataHoje = new Date().toLocaleDateString('pt-BR');
    return `
    <div style="font-family: 'Times New Roman', serif; padding: 20px; color: #000;">
        <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 15px;">
            <h2 style="margin: 0; font-size: 16px;">${SECRETARIA_PDF}</h2>
            <h3 style="margin: 5px 0; font-size: 15px;">${NOME_ESCOLA_PDF}</h3>
            <p style="margin: 8px 0 0 0; font-size: 15px;"><strong>📋 GABARITO OFICIAL - ${dadosProva.nome.toUpperCase()}</strong></p>
            <p style="margin: 3px 0 0 0; font-size: 12px; color: #555;">Documento de uso exclusivo do professor | Emitido em: ${dataHoje}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 13px; background: #f0f0f0;">
            <tr>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Professor(a):</strong> ${emailProfessor}</td>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Disciplina:</strong> ${dadosProva.disciplina}</td>
            </tr>
            <tr>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Bimestre:</strong> ${dadosProva.bimestre}º</td>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Valor Total:</strong> ${dadosProva.questoes.reduce((acc, q) => acc + parseFloat(q.valor || 0), 0).toFixed(1)} pontos</td>
            </tr>
        </table>
    `;
}

// 4. Monta as questões dissertativas (VERSÃO FINAL: SEM NÚMERO DUPLICADO + RETÂNGULO MAIOR)
function montarQuestoes(dadosProva, modo) {
    let html = '';
    
    // 🕵️ DETETIVE: Mostra no console se as imagens estão sendo passadas
    console.log("🔍 DEBUG - Questões recebidas para o PDF:", dadosProva.questoes);
    dadosProva.questoes.forEach((q, i) => {
        console.log(`📸 Questão ${q.numero}: imagemUrl =`, q.imagemUrl ? q.imagemUrl.substring(0, 50) + '...' : 'SEM IMAGEM');
    });
    
    
    dadosProva.questoes.forEach((q, index) => {
        // Linha separadora entre questões (exceto na primeira)
        if (index > 0) {
            html += `<div style="border-bottom: 1px solid #999; margin: 10px 0;"></div>`;
        }
        
        // Verifica se o enunciado já começa com número
        const enunciadoLimpo = q.enunciado.replace(/\n/g, '<br>');
        const jaTemNumero = /^\d+[\).\-\s]/.test(q.enunciado.trim());
        const textoQuestao = jaTemNumero ? enunciadoLimpo : `${q.numero}) ${enunciadoLimpo}`;
        
        html += `
        <div class="questao-print-item" style="margin-bottom: 10px; page-break-inside: avoid;">
            <div style="font-weight: bold; margin-bottom: 8px; font-size: 13px; line-height: 1.4;">
                ${textoQuestao}
            </div>
        `;
        
        // 🆕 Adiciona a imagem se existir (com permissão de CORS para o PDF)
        if (q.imagemUrl) {
            html += `
            <div style="text-align: center; margin: 10px 0;">
                <img src="${q.imagemUrl}" crossorigin="anonymous" style="max-width: 100%; max-height: 300px; border: 1px solid #ddd; border-radius: 4px; display: block; margin: 0 auto;">
            </div>
            `;
        }
        
        if (modo === 'professor') {
            html += `
            <div style="margin-left: 12px; padding: 8px 10px; background: #e8f5e9; border-left: 3px solid #28a745; font-size: 12px; line-height: 1.3;">
                <strong style="color: #28a745;">✅ RESPOSTA:</strong> 
                <span style="color: #1b5e20;">${q.resposta || '<em>(Sem resposta cadastrada)</em>'}</span>
            </div>
            `;
        } else {
            html += `
            <div style="margin-left: 12px; border: 1px solid #000; min-height: 120px; padding: 8px; background: #fff; font-size: 11px;">
                <em style="color: #999;">Resposta:</em>
            </div>
            `;
        }
        
        html += `</div>`;
    });
    
    return html;
}

// 5. Monta o cabeçalho da prova objetiva (Aluno)
function montarCabecalhoObjetivoAluno(dadosProva) {
    const emailProfessor = localStorage.getItem('sb_email') || '____________________';
    return `
    <div style="font-family: 'Times New Roman', serif; padding: 20px; color: #000;">
        <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 15px;">
            <h2 style="margin: 0; font-size: 16px; letter-spacing: 1px;">${SECRETARIA_PDF}</h2>
            <h3 style="margin: 5px 0; font-size: 15px; font-weight: bold;">${NOME_ESCOLA_PDF}</h3>
            <p style="margin: 8px 0 0 0; font-size: 14px;"><strong>AVALIAÇÃO OBJETIVA ${dadosProva.bimestre}º BIMESTRE - ${dadosProva.nome.toUpperCase()}</strong></p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 13px;">
            <tr>
                <td style="padding: 6px; border: 1px solid #000; width: 60%;"><strong>Professor(a):</strong> ${emailProfessor}</td>
                <td style="padding: 6px; border: 1px solid #000; width: 40%;"><strong>Disciplina:</strong> ${dadosProva.disciplina}</td>
            </tr>
            <tr>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Nome Completo do Aluno(a):</strong> _________________________________________________</td>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Ano/Turma:</strong> _________</td>
            </tr>
            <tr>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Nº de Chamada:</strong> _________</td>
                <td style="padding: 6px; border: 1px solid #000;"><strong>Data:</strong> ___/___/______</td>
            </tr>
        </table>
        <div style="background: #f9f9f9; border: 1px solid #ccc; padding: 8px; margin-bottom: 15px; font-size: 12px;">
            <strong>📌 INSTRUÇÕES:</strong>
            <ul style="margin: 5px 0 0 0; padding-left: 20px;">
                <li>Cada questão tem apenas <strong>UMA</strong> resposta correta.</li>
                <li>Marque a alternativa correta no CARTÃO DE RESPOSTAS ou circule a letra.</li>
                <li>Use caneta azul ou preta.</li>
                <li>Valor total: <strong>${dadosProva.questoes.reduce((acc, q) => acc + parseFloat(q.valor || 0), 0).toFixed(1)} pontos</strong></li>
            </ul>
        </div>
    `;
}

// 6. Monta as questões objetivas (VERSÃO ULTRA-ECONÔMICA: APENAS RISCO SEPARADOR)
function montarQuestoesObjetivas(dadosProva, modo) {
    const letras = ['A', 'B', 'C', 'D', 'E'];
    let html = '';
    
    dadosProva.questoes.forEach((q, index) => {
        // Linha separadora entre questões (exceto na primeira)
        if (index > 0) {
            html += `<div style="border-bottom: 1px solid #999; margin: 10px 0;"></div>`;
        }
        
        // Questão sem retângulo, apenas texto limpo
        html += `
        <div class="questao-print-item" style="margin-bottom: 8px; page-break-inside: avoid;">
            
            <!-- Número e Enunciado juntos, minimalista -->
            <div style="font-weight: bold; margin-bottom: 6px; font-size: 13px; line-height: 1.4;">
                ${q.numero}) ${q.enunciado.replace(/\n/g, '<br>')}
            </div>
            
            <!-- Alternativas em texto simples, sem retângulos -->
            <div style="display: flex; flex-direction: column; gap: 2px; margin-left: 12px; font-size: 13px; line-height: 1.3;">
        `;
        
        q.alternativas.forEach((alt, i) => {
            const letra = letras[i];
            const ehCorreta = modo === 'professor' && q.respostaCorreta === letra;
            
            const estiloTexto = ehCorreta ? 'font-weight: bold; color: #008080;' : 'color: #333;';
            const icone = ehCorreta ? ' ✅' : '';
            
            html += `
                <div style="${estiloTexto}">
                    <strong>${letra})</strong> ${alt || '(alternativa não cadastrada)'}${icone}
                </div>
            `;
        });
        
        html += `</div></div>`;
    });
    
    return html;
}

// ========================================================================
// 📄 SISTEMA DE IMPRESSÃO UNIFICADO E BLINDADO (FINAL)
// ========================================================================

// 🏫 CONFIGURAÇÃO DA ESCOLA
const NOME_ESCOLA_PDF = "EMEB PROFESSORA ESTHER VIANNA BOLOGNA";
const SECRETARIA_PDF = "SECRETARIA MUNICIPAL DA EDUCAÇÃO DE BATATAIS";

// 1. Função que LIMPA qualquer resquício de impressão anterior
function limparAmbienteDeImpressao() {
    ['container-impressao', 'container-impressao-obj', 'style-impressao', 'style-impressao-obj'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.remove();
    });
}

// 2. Função Mestra que executa a impressão (BLINDADA CONTRA BLOQUEIO DE IMAGENS)
function executarImpressaoUnificada(htmlContent, containerId, styleId) {
    limparAmbienteDeImpressao();
    
    const container = document.createElement('div');
    container.id = containerId;
    container.innerHTML = htmlContent;
    
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
        @media screen {
            #${containerId} {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: white; z-index: 99999; overflow-y: auto; padding: 20px;
                box-sizing: border-box; font-family: 'Times New Roman', serif;
            }
            #${containerId}::before {
                content: '⏳ Preparando impressão...';
                display: block; text-align: center; padding: 15px; background: #008080;
                color: white; font-weight: bold; margin-bottom: 20px; border-radius: 8px; font-family: sans-serif;
            }
        }
        @media print {
            body > *:not(#${containerId}) { display: none !important; }
            #${containerId} {
                position: static !important; width: 100% !important; height: auto !important;
                overflow: visible !important; padding: 0 !important; background: white !important;
            }
            #${containerId}::before { display: none !important; }
            @page { size: A4; margin: 15mm; }
            .questao-print-item, .questao-card, table, tr, img {
                page-break-inside: avoid !important; break-inside: avoid !important;
            }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(container);
    
    // Aguarda um pouco para o navegador renderizar (incluindo as imagens em Base64)
    setTimeout(() => {
        window.print();
        setTimeout(() => limparAmbienteDeImpressao(), 1000);
    }, 800);
}

// ========================================================================
// 📝 FUNÇÕES DA PROVA DISSERTATIVA (ABERTA)
// ========================================================================
// 🖼️ Converte uma URL de imagem para Base64 (resolve bloqueio de CORS na impressão)
async function converterImagemParaBase64(url) {
    if (!url) return null;
    if (url.startsWith('data:')) return url; // Já é base64
    
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.warn('⚠️ Não foi possível converter imagem:', url);
        return url; // Retorna a URL original se falhar
    }
}

// Função auxiliar: Pega os dados da prova atual (VERSÃO QUE NUNCA ESQUECE A IMAGEM)
function pegarDadosProvaAtual() {
    const nomeProva = document.getElementById('nomeProva').value || 'Prova Sem Nome';
    const bimestre = document.getElementById('bimestre').value;
    const disciplina = document.getElementById('disciplina').value || 'Matemática';
    const peso = document.getElementById('peso').value || '1';
    
    // 🚨 CORREÇÃO: Usa os dados que JÁ ESTÃO NA MEMÓRIA (array questoes), 
    // garantindo que a imagemUrl seja preservada!
    const questoesParaPDF = questoes.map((q, index) => {
        return {
            numero: index + 1,
            enunciado: q.enunciado || '',
            resposta: q.resposta || '',
            valor: q.valor || '1',
            imagemUrl: q.imagemUrl || null // 🆕 GARANTE QUE A IMAGEM VÁ PARA O PDF
        };
    });
    
    console.log("🔍 DEBUG - Questões recebidas para o PDF:", questoesParaPDF);
    questoesParaPDF.forEach((q, i) => {
        console.log(`📸 Questão ${q.numero}: imagemUrl =`, q.imagemUrl ? q.imagemUrl.substring(0, 50) + '...' : 'SEM IMAGEM');
    });
    
    return {
        nome: nomeProva,
        bimestre: bimestre,
        disciplina: disciplina,
        peso: peso,
        questoes: questoesParaPDF
    };
}

// ========================================================================
// 🖼️ FUNÇÃO AUXILIAR: CONVERTE IMAGEM PARA BASE64 (RESOLVE CORS)
// ========================================================================
async function converterImagemParaBase64(url) {
    if (!url) return null;
    if (url.startsWith('data:')) return url; // Já é base64
    
    try {
        const response = await fetch(url, { mode: 'cors' });
        const blob = await response.blob();
        return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.warn('⚠️ Não foi possível converter imagem, usando URL original:', e);
        return url; 
    }
}

// ========================================================================
// 📄 FUNÇÕES DE IMPRESSÃO UNIFICADAS (ALUNO E PROFESSOR)
// ========================================================================

async function gerarPDFProvaAluno() {
    try {
        const dados = pegarDadosProvaAtual();
        if (dados.questoes.length === 0) {
            toast('❌ Adicione pelo menos uma questão!', 'error');
            return;
        }
        
        toast('🖼️ Processando imagens para o PDF...', 'info');
        
        // Converte todas as imagens para Base64 antes de montar o HTML
        for (const q of dados.questoes) {
            if (q.imagemUrl) {
                q.imagemUrl = await converterImagemParaBase64(q.imagemUrl);
            }
        }
        
        const html = montarCabecalhoAluno(dados) + montarQuestoes(dados, 'aluno') + '</div>';
        executarImpressaoUnificada(html, 'container-impressao', 'style-impressao');
        
    } catch (erro) {
        console.error('❌ Erro ao gerar PDF do Aluno:', erro);
        toast('❌ Erro ao gerar PDF. Verifique o console (F12).', 'error');
    }
}

async function gerarPDFProvaProfessor() {
    try {
        const dados = pegarDadosProvaAtual();
        if (dados.questoes.length === 0) {
            toast('❌ Adicione pelo menos uma questão!', 'error');
            return;
        }
        
        toast('🖼️ Processando imagens para o PDF...', 'info');
        
        // Converte todas as imagens para Base64 antes de montar o HTML
        for (const q of dados.questoes) {
            if (q.imagemUrl) {
                q.imagemUrl = await converterImagemParaBase64(q.imagemUrl);
            }
        }
        
        const html = montarCabecalhoProfessor(dados) + montarQuestoes(dados, 'professor') + '</div>';
        executarImpressaoUnificada(html, 'container-impressao', 'style-impressao');
        
    } catch (erro) {
        console.error('❌ Erro ao gerar PDF do Professor:', erro);
        toast('❌ Erro ao gerar PDF. Verifique o console (F12).', 'error');
    }
}
// ========================================================================
// ✅ FUNÇÕES DA PROVA OBJETIVA (LEITURA CIRÚRGICA DO HTML)
// ========================================================================

function pegarDadosProvaObjetivaAtual() {
    const nomeProva = document.getElementById('nomeProvaObj')?.value || 'Prova Sem Nome';
    const bimestre = document.getElementById('bimestreObj')?.value || '1';
    const disciplina = document.getElementById('disciplinaObj')?.value || 'Matemática';
    const qtdAlternativas = parseInt(document.getElementById('qtdAlternativasObj')?.value) || 4;
    
    const container = document.getElementById('questoesObjContainer');
    if (!container) return { questoes: [] };
    
    // Pega APENAS os cards diretos do container (evita duplicação)
    const questoesDivs = container.querySelectorAll(':scope > .questao-card');
    const questoes = [];
    
    questoesDivs.forEach((div, index) => {
        // 1. Enunciado (primeiro textarea)
        const enunciadoEl = div.querySelector('textarea');
        const enunciado = enunciadoEl ? enunciadoEl.value : '';
        
        // 2. Gabarito (radio button checado)
        const gabaritoEl = div.querySelector('input[type="radio"]:checked');
        const respostaCorreta = gabaritoEl ? gabaritoEl.value : 'A';
        
        // 3. Valor
        const valorEl = div.querySelector('input[type="number"]');
        const valor = valorEl ? (valorEl.value || '1') : '1';
        
        // 4. Alternativas: Busca EXATA pelo placeholder gerado no renderizarQuestoesObj
        const alternativas = [];
        const letras = ['A', 'B', 'C', 'D', 'E'];
        for (let i = 0; i < qtdAlternativas; i++) {
            const letra = letras[i];
            const altEl = div.querySelector(`input[type="text"][placeholder="Alternativa ${letra}"]`);
            alternativas.push(altEl ? altEl.value : '');
        }
        
        questoes.push({
            numero: index + 1,
            enunciado: enunciado,
            respostaCorreta: respostaCorreta.toUpperCase(),
            alternativas: alternativas,
            valor: valor
        });
    });
    
    console.log("📦 Dados da Prova Objetiva extraídos com sucesso:", questoes);
    return { nome: nomeProva, bimestre: bimestre, disciplina: disciplina, questoes: questoes };
}

async function imprimirProvaObjetivaAluno() {
    const dados = pegarDadosProvaObjetivaAtual();
    if (dados.questoes.length === 0) return toast('❌ Adicione pelo menos uma questão objetiva!', 'error');
    
    // 🆕 Converte todas as imagens para Base64
    toast('🖼️ Processando imagens...', 'info');
    for (const q of dados.questoes) {
        if (q.imagemUrl) {
            q.imagemUrl = await converterImagemParaBase64(q.imagemUrl);
        }
    }
    
    const html = montarCabecalhoObjetivoAluno(dados) + montarQuestoesObjetivas(dados, 'aluno') + '</div>';
    executarImpressaoUnificada(html, 'container-impressao-obj', 'style-impressao-obj');
}

async function imprimirProvaObjetivaProfessor() {
    const dados = pegarDadosProvaObjetivaAtual();
    if (dados.questoes.length === 0) return toast('❌ Adicione pelo menos uma questão objetiva!', 'error');
    
    // 🆕 Converte todas as imagens para Base64
    toast('🖼️ Processando imagens...', 'info');
    for (const q of dados.questoes) {
        if (q.imagemUrl) {
            q.imagemUrl = await converterImagemParaBase64(q.imagemUrl);
        }
    }
    
    const email = localStorage.getItem('sb_email') || '____________________';
    const nomeEscola = typeof NOME_ESCOLA_PDF !== 'undefined' ? NOME_ESCOLA_PDF : 'ESCOLA ESTADUAL';
    
    let html = `
    <div style="font-family: 'Times New Roman', serif; padding: 20px; color: #000;">
        <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 15px;">
            <h2 style="margin: 0; font-size: 16px;">SECRETARIA DE EDUCAÇÃO</h2>
            <h3 style="margin: 5px 0; font-size: 15px;">${nomeEscola}</h3>
            <p style="margin: 8px 0 0 0; font-size: 15px;"><strong>📋 GABARITO OFICIAL - ${dados.nome.toUpperCase()}</strong></p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 13px; background: #f0f0f0;">
            <tr><td style="padding: 6px; border: 1px solid #000;"><strong>Professor(a):</strong> ${email}</td><td style="padding: 6px; border: 1px solid #000;"><strong>Disciplina:</strong> ${dados.disciplina}</td></tr>
        </table>
    ` + montarQuestoesObjetivas(dados, 'professor') + '</div>';
    
    executarImpressaoUnificada(html, 'container-impressao-obj', 'style-impressao-obj');
}

// ========================================================================
// 🖼️ SISTEMA DE UPLOAD DE IMAGENS PARA O SUPABASE STORAGE
// ========================================================================

async function uploadImagem(file) {
    if (!file) return null;
    
    try {
        toast('📤 Enviando imagem para o Supabase...', 'info');
        console.log('📤 Iniciando upload da imagem:', file.name, 'Tamanho:', file.size);
        
        // Gera um nome único para o arquivo
        const timestamp = Date.now();
        const extensao = file.name.split('.').pop();
        const nomeArquivo = `questao_${timestamp}.${extensao}`;
        
        console.log('📤 Nome do arquivo no Storage:', nomeArquivo);
        
        // 🆕 USA O BUCKET EXISTENTE "enunciados"
        const { data, error } = await supabase.storage
            .from('enunciados')  // ← Mudou de 'imagens-provas' para 'enunciados'
            .upload(nomeArquivo, file, {
                cacheControl: '3600',
                upsert: false
            });
        
        if (error) {
            console.error('❌ Erro no upload do Supabase:', error);
            toast('❌ Erro ao enviar imagem: ' + error.message, 'error');
            return null;
        }
        
        console.log('✅ Upload concluído, obtendo URL pública...');
        
        // Pega a URL pública da imagem
        const { data: urlData } = supabase.storage
            .from('enunciados')  // ← Mudou de 'imagens-provas' para 'enunciados'
            .getPublicUrl(nomeArquivo);
        
        const imageUrl = urlData.publicUrl;
        console.log('✅ Imagem enviada com sucesso! URL:', imageUrl);
        toast('✅ Imagem enviada ao Supabase!', 'success');
        
        return imageUrl;
        
    } catch (e) {
        console.error('❌ Erro crítico no upload:', e);
        toast('❌ Falha ao enviar imagem: ' + e.message, 'error');
        return null;
    }
}

// ========================================================================
// 🎨 ILUSTRAÇÃO DE QUESTÕES — Mini-Modal (OMR 2.0)
// Guardião: Chat parceiro OMR · Contrato: prefixo il_; CSS escopado
// ========================================================================
(function() {
  'use strict';
  if (window.__il_modalCriado) return;
  window.__il_modalCriado = true;

  // ---------- CSS escopado ----------
  var style = document.createElement('style');
  style.id = 'il_estilos';
  style.textContent = [
    '#il_modal{position:fixed;inset:0;z-index:100001;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.6);padding:16px}',
    '#il_modal.il_aberto{display:flex}',
    '#il_card{background:#fff;width:min(600px,95vw);max-height:90vh;overflow:auto;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.4);padding:20px;color:#1e293b}',
    '.il_topo{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}',
    '.il_titulo{font-size:16px;font-weight:700;color:#1e293b}',
    '.il_fechar{background:#f1f5f9;border:none;width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:16px;color:#64748b}',
    '.il_fechar:hover{background:#e2e8f0}',
    '.il_label{display:block;font-size:12px;font-weight:600;color:#475569;margin:0 0 4px}',
    '.il_select,.il_input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-size:14px;background:#fff;color:#1e293b;font-family:inherit}',
    '.il_select:focus,.il_input:focus{outline:none;border-color:#6366f1;box-shadow:0 0 0 3px rgba(99,102,241,.15)}',
    '.il_linha{margin-bottom:12px}',
    '.il_campos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}',
    '.il_preview{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}',
    '.il_preview svg{max-width:100%;height:auto}',
    '.il_acoes{display:flex;gap:10px;justify-content:flex-end}',
    '.il_btn{padding:9px 18px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit}',
    '.il_btn_primario{background:#6366f1;color:#fff}',
    '.il_btn_primario:hover{background:#4f46e5}',
    '.il_btn_secundario{background:#f1f5f9;color:#475569}',
    '.il_btn_secundario:hover{background:#e2e8f0}',
    '.il_btn:disabled{opacity:.5;cursor:not-allowed}'
  ].join('\n');
  document.head.appendChild(style);

  // ---------- HTML do modal ----------
  var modal = document.createElement('div');
  modal.id = 'il_modal';
  modal.innerHTML =
    '<div id="il_card">' +
      '<div class="il_topo">' +
        '<div class="il_titulo">🎨 Ilustrar Questão</div>' +
        '<button type="button" id="il_btnFechar" class="il_fechar" title="Fechar">✕</button>' +
      '</div>' +
      '<div class="il_linha">' +
        '<label class="il_label" for="il_selectTipo">Tipo de ilustração</label>' +
        '<select id="il_selectTipo" class="il_select"></select>' +
      '</div>' +
      '<div id="il_camposContainer" class="il_campos"></div>' +
      '<div class="il_preview" id="il_preview"><span style="color:#94a3b8;font-size:13px;">Selecione um tipo para ver o preview</span></div>' +
      '<div class="il_acoes">' +
        '<button type="button" id="il_btnCancelar" class="il_btn il_btn_secundario">Cancelar</button>' +
        '<button type="button" id="il_btnInserir" class="il_btn il_btn_primario">✅ Inserir na questão</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);

  // ---------- Estado ----------
  var il_questaoAtual = null;
  var il_parametros = {};

  // ---------- Preenche o select de tipos ----------
  function il_preencherSelect() {
    var select = document.getElementById('il_selectTipo');
    if (!select) return;
    var tipos = window.OMRIlustracao.getTipos();
    select.innerHTML = tipos.map(function(t) {
      return '<option value="' + t.id + '">' + t.label + '</option>';
    }).join('');
  }

  // ---------- Renderiza campos de parâmetro ----------
  function il_renderizarCampos(tipo) {
    var container = document.getElementById('il_camposContainer');
    if (!container) return;
    var campos = window.OMRIlustracao.getCampos(tipo);
    if (!campos || campos.length === 0) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = campos.map(function(c) {
      var valor = il_parametros[c.k] !== undefined ? il_parametros[c.k] : (c.def !== undefined ? c.def : '');
      if (c.t === 'number') {
        return '<div class="il_linha"><label class="il_label" for="il_param_' + c.k + '">' + c.l + '</label>' +
          '<input type="number" id="il_param_' + c.k + '" class="il_input" value="' + valor + '" min="' + (c.min||0) + '" max="' + (c.max||99) + '" step="' + (c.step||1) + '"></div>';
      } else {
        return '<div class="il_linha"><label class="il_label" for="il_param_' + c.k + '">' + c.l + '</label>' +
          '<input type="text" id="il_param_' + c.k + '" class="il_input" value="' + valor + '"></div>';
      }
    }).join('');

    // Liga eventos de mudança
    campos.forEach(function(c) {
      var input = document.getElementById('il_param_' + c.k);
      if (input) {
        input.addEventListener('input', function() {
          il_parametros[c.k] = c.t === 'number' ? parseFloat(input.value) || 0 : input.value;
          il_atualizarPreview();
        });
      }
    });
  }

  // ---------- Atualiza o preview ----------
  function il_atualizarPreview() {
    var preview = document.getElementById('il_preview');
    if (!preview) return;
    var tipo = document.getElementById('il_selectTipo').value;
    if (!tipo || tipo === 'none') {
      preview.innerHTML = '<span style="color:#94a3b8;font-size:13px;">Selecione um tipo para ver o preview</span>';
      return;
    }
    var svg = window.OMRIlustracao.renderizar(tipo, il_parametros, false);
    preview.innerHTML = svg || '<span style="color:#94a3b8;font-size:13px;">Preview indisponível</span>';
  }

  // ---------- Abre o modal ----------
  window.il_abrirModal = function(questaoIndex) {
    if (!window.OMRIlustracao) {
      alert('⚠️ Motor de ilustrações não carregado!');
      return;
    }
    il_questaoAtual = questaoIndex;
    il_parametros = {};
    il_preencherSelect();
    modal.classList.add('il_aberto');
    // Dispara mudança inicial
    setTimeout(function() {
      document.getElementById('il_selectTipo').dispatchEvent(new Event('change'));
    }, 50);
  };

  // ---------- Fecha o modal ----------
  function il_fecharModal() {
    modal.classList.remove('il_aberto');
    il_questaoAtual = null;
  }

  // ---------- Inserir na questão ----------
  function il_inserirNaQuestao() {
    if (il_questaoAtual === null) return;
    var tipo = document.getElementById('il_selectTipo').value;
    if (!tipo || tipo === 'none') {
      alert('Selecione um tipo de ilustração!');
      return;
    }
    var svg = window.OMRIlustracao.renderizar(tipo, il_parametros, false);
    if (!svg) {
      alert('Erro ao gerar SVG!');
      return;
    }
    // Insere o SVG no enunciado da questão
    // (ajuste conforme a estrutura do seu provas.js)
    if (typeof questoes !== 'undefined' && questoes[il_questaoAtual]) {
      questoes[il_questaoAtual].ilustracao = svg;
      questoes[il_questaoAtual].ilustracaoTipo = tipo;
      questoes[il_questaoAtual].ilustracaoParams = JSON.parse(JSON.stringify(il_parametros));
      if (typeof renderizarQuestoes === 'function') renderizarQuestoes();
      toast('🎨 Ilustração inserida na questão!', 'success');
    } else {
      alert('Erro: questão não encontrada!');
      return;
    }
    il_fecharModal();
  }

  // ---------- Eventos ----------
  document.getElementById('il_btnFechar').addEventListener('click', il_fecharModal);
  document.getElementById('il_btnCancelar').addEventListener('click', il_fecharModal);
  document.getElementById('il_btnInserir').addEventListener('click', il_inserirNaQuestao);
  document.getElementById('il_selectTipo').addEventListener('change', function() {
    var tipo = this.value;
    il_parametros = window.OMRIlustracao.getPadrao(tipo) || {};
    il_renderizarCampos(tipo);
    il_atualizarPreview();
  });
  modal.addEventListener('click', function(e) {
    if (e.target === modal) il_fecharModal();
  });

  console.log('🎨 [ILUSTRAÇÃO] Mini-modal criado!');
})();