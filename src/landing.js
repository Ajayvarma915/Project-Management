//the page shown at the server's address: HTML for a browser, JSON for anything else
export const about={
  name:'Project Camp API',
  description:'Backend for team project management: accounts with email verification, projects, members with three roles, tasks, subtasks and notes',
  status:'running',
  healthCheck:'/api/v1/healthcheck',
  routes:['auth','projects','tasks','notes'].map((name)=>`/api/v1/${name}`),
  source:'https://github.com/Ajayvarma915/Project-Management'
}

const stack=['Node.js','Express 5','MongoDB','Mongoose','JWT','bcrypt','express-validator','Multer','Nodemailer']

const steps=[
  'Register with an email, a lowercase username and a strong password.',
  'Log in to receive an access token.',
  'Send it as “Authorization: Bearer <token>”. Creating a project makes you its admin.'
]

//method, path, what it does, who may call it
export const groups=[
  {title:'Accounts',endpoints:[
    ['POST','/api/v1/auth/register','Create an account and send a verification email','Public'],
    ['GET','/api/v1/auth/verify-email/:verificationToken','Confirm an email address','Public'],
    ['POST','/api/v1/auth/login','Log in','Public'],
    ['POST','/api/v1/auth/refresh-token','Get a new access token','Public'],
    ['POST','/api/v1/auth/forgot-password','Email a password reset link','Public'],
    ['POST','/api/v1/auth/reset-password/:resetToken','Set a new password from the link','Public'],
    ['GET','/api/v1/auth/current-user','Your profile','Signed in'],
    ['POST','/api/v1/auth/change-password','Change your password','Signed in'],
    ['POST','/api/v1/auth/resend-email-verification','Send the verification email again','Signed in'],
    ['POST','/api/v1/auth/logout','Log out','Signed in']
  ]},
  {title:'Projects and members',endpoints:[
    ['GET','/api/v1/projects','Your projects and your role in each','Signed in'],
    ['POST','/api/v1/projects','Create a project','Signed in'],
    ['GET','/api/v1/projects/:projectId','Project details','Any member'],
    ['PUT','/api/v1/projects/:projectId','Rename or edit a project','Admin'],
    ['DELETE','/api/v1/projects/:projectId','Delete a project and everything in it','Admin'],
    ['GET','/api/v1/projects/:projectId/members','List members','Any member'],
    ['POST','/api/v1/projects/:projectId/members','Add a member by email','Admin'],
    ['PUT','/api/v1/projects/:projectId/members/:userId','Change a member’s role','Admin'],
    ['DELETE','/api/v1/projects/:projectId/members/:userId','Remove a member','Admin']
  ]},
  {title:'Tasks and subtasks',endpoints:[
    ['GET','/api/v1/tasks/:projectId','List tasks','Any member'],
    ['POST','/api/v1/tasks/:projectId','Create a task with up to 5 attachments','Admin or project admin'],
    ['GET','/api/v1/tasks/:projectId/t/:taskId','Task with its assignee and subtasks','Any member'],
    ['PUT','/api/v1/tasks/:projectId/t/:taskId','Edit a task, its status or assignee','Admin or project admin'],
    ['DELETE','/api/v1/tasks/:projectId/t/:taskId','Delete a task','Admin or project admin'],
    ['POST','/api/v1/tasks/:projectId/t/:taskId/subtasks','Add a subtask','Admin or project admin'],
    ['PUT','/api/v1/tasks/:projectId/st/:subTaskId','Tick off a subtask (members) or rename it','Any member'],
    ['DELETE','/api/v1/tasks/:projectId/st/:subTaskId','Delete a subtask','Admin or project admin']
  ]},
  {title:'Notes',endpoints:[
    ['GET','/api/v1/notes/:projectId','List notes','Any member'],
    ['POST','/api/v1/notes/:projectId','Write a note','Admin'],
    ['GET','/api/v1/notes/:projectId/n/:noteId','Read a note','Any member'],
    ['PUT','/api/v1/notes/:projectId/n/:noteId','Edit a note','Admin'],
    ['DELETE','/api/v1/notes/:projectId/n/:noteId','Delete a note','Admin']
  ]},
  {title:'System',endpoints:[
    ['GET','/api/v1/healthcheck','Server status','Public']
  ]},
]

const escape=(text)=>String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')

const row=([method,path,summary,access])=>`
      <li>
        <span class="method ${method.toLowerCase()}">${method}</span>
        <code>${escape(path).replace(/(:\w+)/g,'<em>$1</em>')}</code>
        <span class="summary">${escape(summary)}</span>
        <span class="access${access==='Public'?' public':''}">${escape(access)}</span>
      </li>`

const total=groups.reduce((sum,group)=>sum+group.endpoints.length,0)

export const landingPage=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(about.name)}</title>
<meta name="description" content="${escape(about.description)}">
<style>
  :root{--bg:#ffffff;--text:#16181d;--muted:#5b616e;--line:#e4e6eb;--soft:#f6f7f9;--accent:#1f5fd6;--accent-text:#ffffff;
        --get:#0b6b4f;--post:#1f5fd6;--put:#8a5300;--patch:#8a5300;--delete:#b3261e}
  @media (prefers-color-scheme:dark){:root{--bg:#0f1115;--text:#e8eaf0;--muted:#9aa1af;--line:#262a33;--soft:#161920;--accent:#7aa7ff;--accent-text:#0f1115;
        --get:#5fd0a8;--post:#7aa7ff;--put:#e6b35a;--patch:#e6b35a;--delete:#ff8a80}}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--bg);color:var(--text);font:15px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  main{max-width:880px;margin:0 auto;padding:56px 20px 72px}
  .status{display:inline-flex;align-items:center;gap:8px;color:var(--muted);font-size:13px}
  .status::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--get)}
  h1{font-size:34px;line-height:1.2;letter-spacing:-.02em;margin:12px 0 10px}
  .lead{color:var(--muted);font-size:17px;max-width:62ch}
  .actions{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}
  a.button{display:inline-block;padding:9px 16px;border-radius:8px;border:1px solid var(--line);color:var(--text);text-decoration:none;font-weight:600}
  a.button.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}
  a.button:hover{filter:brightness(1.08)}
  a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .stack{display:flex;flex-wrap:wrap;gap:6px;list-style:none}
  .stack li{background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:2px 11px;font-size:13px;color:var(--muted)}
  h2{font-size:20px;margin:44px 0 10px}
  h3{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:26px 0 6px}
  ol.steps{padding-left:20px;max-width:70ch}
  ul.endpoints{list-style:none;border-top:1px solid var(--line)}
  ul.endpoints li{display:grid;grid-template-columns:62px minmax(0,1.15fr) minmax(0,1fr) auto;gap:12px;align-items:baseline;padding:9px 0;border-bottom:1px solid var(--line)}
  .method{font:700 11px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace}
  .get{color:var(--get)}.post{color:var(--post)}.put{color:var(--put)}.patch{color:var(--patch)}.delete{color:var(--delete)}
  code{font:13px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}
  code em{font-style:normal;color:var(--muted)}
  .summary{color:var(--muted);font-size:14px}
  .access{justify-self:end;font-size:12px;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:0 7px;white-space:nowrap}
  .access.public{color:var(--get)}
  footer{margin-top:44px;color:var(--muted);font-size:13px}
  @media (max-width:640px){
    h1{font-size:28px}
    ul.endpoints li{grid-template-columns:52px minmax(0,1fr) auto;row-gap:2px}
    .summary{grid-column:2 / -1;grid-row:2}
    .access{grid-column:3;grid-row:1}
  }
</style>
</head>
<body>
<main>
  <span class="status">REST API · running</span>
  <h1>${escape(about.name)}</h1>
  <p class="lead">${escape(about.description)}.</p>
  <div class="actions">
    <a class="button primary" href="${about.source}">View source on GitHub</a>
    <a class="button" href="${about.healthCheck}">Health check</a>
  </div>
  <ul class="stack" aria-label="Built with">${stack.map((item)=>`<li>${escape(item)}</li>`).join('')}</ul>

  <h2>Getting started</h2>
  <ol class="steps">${steps.map((step)=>`<li>${escape(step)}</li>`).join('')}</ol>

  <h2>${total} endpoints</h2>${groups.map((group)=>`
  <section>
    <h3>${escape(group.title)}</h3>
    <ul class="endpoints">${group.endpoints.map(row).join('')}
    </ul>
  </section>`).join('')}

  <footer>Hosted on a free server that sleeps when idle, so the first request after a quiet spell can take about a minute.</footer>
</main>
</body>
</html>`
