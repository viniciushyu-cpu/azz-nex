/* Infraestrutura de teste: não integra nem substitui o painel operacional. */
(function(root){
'use strict';
class ConnectionError extends Error {
  constructor(code,message,status=0,stage='CONEXAO'){super(message);this.name='ConnectionError';this.code=code;this.status=status;this.stage=stage;}
}
function createConnection(config,{fetchImpl=globalThis.fetch,timeout=12000}={}) {
  let url;
  try { url=new URL(config.url); } catch { throw new ConnectionError('CONFIG','Informe a Project URL oficial do Supabase.'); }
  if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)
    throw new ConnectionError('CONFIG','Use a origem HTTPS oficial, sem caminho, parâmetros ou credenciais.');
  const key=String(config.publicKey||'').trim();
  let legacy=false;
  try { const payload=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))); legacy=payload.role==='anon'; } catch {}
  if(!key.startsWith('sb_publishable_')&&!legacy)
    throw new ConnectionError('CONFIG','Use somente uma chave publishable/anon pública.');
  async function request(path,{method='GET',body,token}={}){
    if(!path.startsWith('/')||path.startsWith('//'))throw new ConnectionError('CONFIG','Caminho inválido.');
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
    try {
      const headers={apikey:key,'Content-Type':'application/json'};
      // Chaves sb_publishable não são JWTs e não devem ser usadas como Bearer.
      if(token)headers.Authorization='Bearer '+token;
      if(path.startsWith('/rest/v1/')&&['POST','PATCH'].includes(method))headers.Prefer='return=representation';
      const response=await fetchImpl(url.origin+path,{method,headers,signal:controller.signal,
        ...(body===undefined?{}:{body:JSON.stringify(body)})});
      let data;try {const text=await response.text();data=text?JSON.parse(text):null;}catch {throw new ConnectionError('RESPOSTA','O serviço retornou uma resposta inesperada.',response.status);}
      if(!response.ok){
        const stage=path.startsWith('/auth/v1/token?')?'AUTENTICACAO':path.startsWith('/rest/v1/perfis?')?'PERFIL':path.startsWith('/auth/')?'SESSAO':path.startsWith('/rest/v1/rpc/')?'OPERACAO':'CONSULTA';
        const knownAuth={
          invalid_credentials:['CREDENCIAIS','O Supabase não aceitou esse usuário e senha. Use a senha do acesso de Vinicius, Allan ou Alex no Supabase, que pode ser diferente da senha da versão antiga.'],
          email_not_confirmed:['EMAIL_NAO_CONFIRMADO','O login foi recusado porque o e-mail deste usuário ainda não foi confirmado no Supabase. O gestor precisa conferir Authentication → Users.'],
          user_banned:['USUARIO_BLOQUEADO','Este usuário está bloqueado no Supabase. O gestor precisa conferir o cadastro.'],
          email_provider_disabled:['LOGIN_DESABILITADO','O acesso por e-mail e senha está desabilitado no Supabase.'],
          captcha_failed:['CAPTCHA','O Supabase exige uma verificação de segurança que não foi concluída.'],
          over_request_rate_limit:['LIMITE','Houve muitas tentativas. Aguarde alguns minutos antes de tentar novamente.'],
          request_timeout:['TIMEOUT','O Supabase demorou a responder. Tente novamente.']
        };
        const authError=stage==='AUTENTICACAO'&&knownAuth[data?.error_code||data?.code];
        if(authError)throw new ConnectionError(authError[0],authError[1],response.status,stage);
        let code=response.status===401?'AUTH':response.status===403?'PERMISSAO':response.status===409?'CONFLITO':'HTTP';
        let message=response.status===401?'Acesso recusado. Confira a configuração pública e, no login, o usuário e a senha.':
          response.status===403?'Acesso recusado pelas permissões do servidor.':
          response.status===409?'Registro duplicado ou conflito. Atualize antes de tentar novamente.':
          response.status===429?'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.':
          'O serviço recusou a operação (HTTP '+response.status+').';
        if(stage==='AUTENTICACAO'&&code==='HTTP')message='O Supabase recusou a autenticação (HTTP '+response.status+'). Não execute o SQL novamente; envie uma captura desta mensagem.';
        if(stage==='PERFIL')message='O login foi aceito, mas não foi possível consultar seu perfil (HTTP '+response.status+').';
        if(stage==='CONSULTA'){
          if(data?.code==='PGRST205'||data?.code==='42P01')message='As tabelas do teste ainda não estão disponíveis na API. Se o SQL já terminou sem erro, aguarde um minuto e tente novamente.';
          else if(data?.code==='42703'||data?.code==='PGRST100')message='A consulta do painel não corresponde à estrutura do teste (HTTP '+response.status+'). Envie uma captura; não altere o banco.';
          else message='Não foi possível consultar os registros do teste (HTTP '+response.status+').';
        }
        if(stage==='OPERACAO'){
          if(data?.code==='40001'||data?.code==='PT409'){code='CONFLITO';message='Outro usuário alterou este registro. Sua alteração não foi gravada. Atualize antes de continuar.';}
          else if(data?.code==='23505'){code='CONFLITO';message='Registro já cadastrado ou operação já confirmada. Atualize a lista antes de tentar novamente.';}
          else if(data?.code==='22023'){code='DADOS';message='O servidor não confirmou a operação. Confira os dados obrigatórios e atualize a lista; o veículo pode já ter sido recebido ou saído.';}
        }
        throw new ConnectionError(code,message,response.status,stage);
      }
      return data;
    } catch(error){
      if(error instanceof ConnectionError)throw error;
      if(controller.signal.aborted)throw new ConnectionError('TIMEOUT','O servidor demorou a responder. Tente novamente.');
      throw new ConnectionError('REDE','Não foi possível alcançar o Supabase. Verifique a Project URL, DNS, conexão e bloqueios do navegador.');
    } finally {clearTimeout(timer);}
  }
  async function login(email,password,expectedRole){
    const auth=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
    if(!auth?.access_token||!auth.user?.id)throw new ConnectionError('RESPOSTA','Sessão inválida.');
    try {
      const profiles=await request('/rest/v1/perfis?select=usuario_id,nome,funcao&usuario_id=eq.'+encodeURIComponent(auth.user.id),{token:auth.access_token});
      if(!Array.isArray(profiles)||profiles.length!==1||profiles[0].funcao!==expectedRole)
        throw new ConnectionError('PERFIL','O login foi aceito, mas o perfil está ausente ou não corresponde ao usuário selecionado. Confirme o cadastro oficial.',0,'PERFIL');
      return {access_token:auth.access_token,refresh_token:auth.refresh_token,expires_at:Date.now()+Number(auth.expires_in||0)*1000,user:auth.user,profile:profiles[0]};
    } catch(error){
      try {await request('/auth/v1/logout',{method:'POST',token:auth.access_token});}catch {}
      throw error;
    }
  }
  async function loginName(username,password,expectedRole){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await fetchImpl(config.authEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password}),signal:controller.signal});
      const data=await response.json();
      if(!response.ok)throw new ConnectionError(response.status===429?'LIMITE':'CREDENCIAIS',response.status===429?'Muitas tentativas. Aguarde alguns minutos.':response.status===503?'O acesso está temporariamente indisponível. Tente novamente.':'Nome ou senha não conferem. Confira e tente novamente.',response.status,'AUTENTICACAO');
      if(!data.access_token||!data.user?.id||data.profile?.funcao!==expectedRole)throw new ConnectionError('PERFIL','Não foi possível confirmar seu perfil.');
      return {access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Number(data.expires_in||0)*1000,user:{id:data.user.id,email:data.user.email||''},profile:data.profile};
    }catch(error){if(error instanceof ConnectionError)throw error;throw new ConnectionError('REDE','Não foi possível conectar. Confira sua conexão e tente novamente.');}finally{clearTimeout(timer);}
  }
  return {request,login,loginName};
}
root.AzzConnection={createConnection,ConnectionError};
})(globalThis);
