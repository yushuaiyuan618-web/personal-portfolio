(() => {
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const opening = $(".opening-slate");
  if (document.documentElement.classList.contains("show-opening")) {
    const events = new AbortController();
    const options = { signal:events.signal, capture:true, passive:true };
    function dismissOpening() {
      document.documentElement.classList.remove("show-opening");
      events.abort();
      opening.remove();
    }
    opening.addEventListener("animationend", event => {
      if (event.animationName === "opening-lift") dismissOpening();
    }, options);
    for (const event of ["pointerdown","keydown","wheel","pagehide","focusin"]) {
      window.addEventListener(event,dismissOpening,options);
    }
    // CSS can finish before deferred scripts run on a slow device.
    if (!opening.getAnimations().some(animation => animation.playState === "running")) dismissOpening();
  } else {
    opening.remove();
  }
  const menu = $("#mobile-nav");
  const menuToggle = $(".menu-toggle");
  function closeMenu(){
    menu.hidden=true;menuToggle.setAttribute("aria-expanded","false");
    menuToggle.setAttribute("aria-label","打开导航");
    $("use",menuToggle).setAttribute("href","#menu-icon");
  }
  menuToggle.addEventListener("click",()=>{
    if(!menu.hidden){closeMenu();return}
    menu.hidden=false;menuToggle.setAttribute("aria-expanded","true");
    menuToggle.setAttribute("aria-label","关闭导航");$("use",menuToggle).setAttribute("href","#close");
  });
  menu.addEventListener("click",closeMenu);
  document.addEventListener("click",e=>{if(!menu.hidden&&!e.target.closest(".masthead")) closeMenu()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){closeMenu();menuToggle.focus()}});
  matchMedia("(min-width:681px)").addEventListener("change",closeMenu);
  function markSection(){
    const top=window.scrollY+innerHeight*.28;
    let id="#top";
    for(const section of ["#work","#about","#contact"]){
      if($(section).getBoundingClientRect().top+window.scrollY<=top) id=section;
    }
    $$(".desktop-nav a").forEach(a=>{
      if(a.hash===id) a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");
    });
  }
  let scrollFrame=0;
  addEventListener("scroll",()=>{if(!scrollFrame) scrollFrame=requestAnimationFrame(()=>{markSection();scrollFrame=0})},{passive:true});
  markSection();
  const localTime=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
  function clock(){if(!document.hidden) $("#local-clock").textContent=localTime.format(new Date())}
  clock();setInterval(clock,1000);
  const cards=$$(".work-card");
  $$(".filters button").forEach(button=>button.addEventListener("click",()=>{
    const value=button.dataset.filter;
    $$(".filters button").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    cards.forEach(c=>{c.hidden=value!=="all"&&c.dataset.kind!==value});
    $("#filter-status").textContent="已显示 "+cards.filter(c=>!c.hidden).length+" 个作品";
  }));
  $$(".copy-email").forEach(button => {
    const row = button.closest(".email-row");
    const mail = $(".email-link",row).getAttribute("href").slice(7);
    const label = $(".email-kind",row).textContent;
    let timer;
    button.addEventListener("click",async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(mail);
        copied = true;
      } catch {
        const box = document.createElement("textarea");
        box.value = mail;
        box.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0";
        document.body.append(box);
        box.select();
        try { copied = document.execCommand("copy"); } catch {}
        box.remove();
        button.focus();
      }
      $("span",button).textContent = copied ? "已复制" : "请选中地址复制";
      $("#copy-status").textContent = copied ? label+"已复制" : "请选中 "+mail+" 后复制";
      clearTimeout(timer);
      timer = setTimeout(() => { $("span",button).textContent = "复制"; },2400);
    });
  });

  // Pin line references to the code and notes used by these demos.
  const account = "https://github.com/yushuaiyuan618-web";
  const studyRepo = {
    name: "ai-study-assistant",
    revision: "734d679489b883ed6f04d179f4cf651f5830bed7"
  };
  const siteRepo = {
    name: "personal-portfolio",
    revision: "bd8b06a28c28b235c0869bd08c3f02a8fdaca487"
  };
  function fileUrl(repo, path, lines) {
    return `${account}/${repo.name}/blob/${repo.revision}/${path}#${lines}`;
  }
  const projects = {
    ai: {
      number:"01", english:"AI ENGINEERING", title:"AI 学习助手",
      intro:"选择免费云端即可提问、生成测验或制定计划，免登录、免下载模型。试试两份示例笔记，看看 AI 如何跨资料查找依据。共享算力忙时需排队，私密资料可选择本机运行。",
      skills:["云端与本机推理","混合检索","双语交互"],
      repo: studyRepo,
      files: [
        {label:"检索相关段落", path:"app/rag_service.py", lines:"L289-L322"},
        {label:"解析上传文档", path:"app/document_service.py", lines:"L193-L227"},
        {label:"结合原文生成回答", path:"app/ai_service.py", lines:"L533-L559"},
        {label:"返回回答与引用来源", path:"app/rag_service.py", lines:"L387-L397"}
      ],
      demo:`<a class="study-launch" href="./study/">打开 AI 学习助手 <svg class="icon"><use href="#arrow-up-right"/></svg></a>
        <span class="sample-label">项目样例 · 文档问答回放</span><h3>一个回答，如何回到原文？</h3>
        <div class="demo-controls" aria-label="选择示例问题">
          <button type="button" data-topic="0" aria-pressed="true">训练、验证和测试各做什么？</button><button type="button" data-topic="1" aria-pressed="false">学习率有什么用？</button><button type="button" data-topic="2" aria-pressed="false">怎样识别过拟合？</button>
        </div><p class="answer" aria-live="polite"></p><details class="source"><summary>查看引用原文</summary>
          <blockquote lang="en"></blockquote>
          <a id="source-location" target="_blank" rel="noopener noreferrer"></a>
        </details>`
    },
    research: {
      number:"02", english:"DATA RESEARCH", title:"纳米颗粒粒径建模",
      intro:"我用实验测量数据研究二氧化钛颗粒在模拟肺液中的粒径。同一次实验会产生多个时间点的记录，划分数据时要把这些记录放在一起。下面用六组虚构实验演示这个过程。",
      skills:["数据质控","分组验证","模型评估"],
      repo: siteRepo,
      files: [
        {label:"五折分组与测试集隔离演示", path:"js/main.js", lines:"L142-L170"}
      ],
      demo:`<span class="sample-label">方法演示 · 合成样例</span><h3>独立测试集留出后，哪些数据会轮换？</h3>
        <p class="demo-note">A–F 各代表一次独立实验，数字代表同次实验的三个测量时间点。</p>
        <div class="holdout"><div><h4>独立测试集 · 预先封存</h4><p>F 的所有记录留到最终评估。</p></div><div class="samples" id="test-samples"></div></div>
        <h4 class="fold-title">开发集 A–E · 五折分组交叉验证</h4>
        <div class="demo-controls" id="fold-controls" role="group" aria-label="选择要查看的验证折"></div>
        <div class="group-grid"><div><h4>训练折 · 拟合模型</h4><div class="samples" id="train-samples"></div></div><div><h4>验证折 · 比较候选方案</h4><div class="samples" id="validation-samples"></div></div></div>
        <p class="research-note" aria-live="polite" id="split-note"></p>
        <p class="demo-note">比较五折验证结果，选定模型与超参数。方案锁定后，用全部 A–E 重新拟合，最后在 F 上评估。</p>`
    },
    teaching: {
      number:"03", english:"LEARNING DESIGN", title:"几何解题工作坊",
      intro:"在小学奥数辅导中，我常请学生先拼图，再用自己的话解释公式。这个小实验重现了其中一种方法。改变上底，看看两份相同的直角梯形能拼出什么。",
      skills:["几何可视化","变式练习","解题表达"],
      repo: siteRepo,
      files: [
        {label:"梯形拼合与面积计算演示", path:"js/main.js", lines:"L171-L200"}
      ],
      demo:`<span class="sample-label">教学演示 · 面积推导</span><h3>梯形面积为什么要除以二？</h3>
        <div class="demo-controls" aria-label="切换梯形视图"><button type="button" data-pair="single" aria-pressed="true">单个梯形</button><button type="button" data-pair="pair" aria-pressed="false">拼成矩形</button></div>
        <canvas class="demo-canvas" id="geometry" role="img" aria-label="直角梯形示意"></canvas>
        <label class="range-line" for="top-base">上底 a <input id="top-base" type="range" min="1" max="7" value="3" step="1"><output id="base-value" for="top-base">3</output></label>
        <p class="math-result" id="area" aria-live="polite"></p>`
    }
  };
  function repoLink(project, label) {
    const url = account + "/" + project.repo.name;
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${label}，在 GitHub 查看${project.title}的${project.repo === siteRepo ? "演示" : "项目"}仓库">
      <svg class="icon" aria-hidden="true"><use href="#github"/></svg>${label}
    </a>`;
  }
  function codeLink(project, file, shortLabel) {
    const url = fileUrl(project.repo, file.path, file.lines);
    const content = shortLabel || `<span>${file.label}</span><code>${file.path}</code>`;
    const label = shortLabel ? shortLabel + "，" + file.label : file.label;
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${label}，在 GitHub 查看 ${file.path}">
      <svg class="icon" aria-hidden="true"><use href="#code"/></svg>${content}
    </a>`;
  }
  for (const card of cards) {
    const project = projects[card.dataset.kind];
    const isDemo = project.repo === siteRepo;
    card.insertAdjacentHTML("beforeend", `
      <div class="work-links">
        ${repoLink(project, isDemo ? "本站仓库" : "项目仓库")}
        ${codeLink(project, project.files[0], isDemo ? "演示源码" : "检索源码")}
      </div>`);
  }
  function projectSources(project) {
    return `<section class="source-index" aria-label="GitHub 源码">
      <div class="source-heading">
        <h3>${project.repo === siteRepo ? "演示源码" : "项目源码"}</h3>
        ${repoLink(project,project.repo.name)}
      </div>
      <div class="source-files">${project.files.map(file => codeLink(project,file)).join("")}</div>
    </section>`;
  }
  const topics=[
    {answer:"训练集用来拟合模型参数。验证集用来比较候选模型、超参数和预处理方案。独立测试集在开发前就留出，等方案确定后才用来评估泛化表现。用测试结果反复挑方案，会让最终评估偏乐观。",quote:"The training set is used to fit model parameters. The validation set is used during development to compare choices such as model settings and preprocessing. The test set should remain separate until the end so it can provide a less biased estimate of performance on unseen data.",line:9},
    {answer:"学习率决定每次更新参数的步长。步子太大可能越过合适的位置，太小则会让训练变慢。",quote:"The learning rate controls the size of each update. A rate that is too large can overshoot useful parameter values, while a rate that is too small can make training unnecessarily slow.",line:13},
    {answer:"如果模型在训练样本上表现很好，换到新样本上却明显变差，就值得检查它是否学到了训练集特有的噪声。",quote:"Overfitting happens when a model learns details or noise that are specific to the training data and then performs poorly on new examples.",line:17}
  ];
  function selectButton(buttons,chosen){buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===chosen)))}
  function aiDemo(){
    const buttons=$$("[data-topic]");
    function select(b){
      selectButton(buttons,b);
      const t=topics[Number(b.dataset.topic)];$(".answer").textContent=t.answer;
      $(".source blockquote").textContent=t.quote;
      const reference = $("#source-location");
      reference.href = fileUrl(studyRepo,"examples/sample_study_notes.txt","L"+t.line);
      reference.textContent = "GitHub · sample_study_notes.txt · 第 "+t.line+" 行";
    }
    buttons.forEach(b=>b.addEventListener("click",()=>select(b)));select(buttons[0]);
  }
  function researchDemo(){
    const development = ["A","B","C","D","E"];
    function showRecords(container,groups){
      const chips = groups.flatMap(group => [1,2,3].map(time => {
        const chip = document.createElement("span");
        chip.textContent = group + time;
        return chip;
      }));
      container.replaceChildren(...chips);
    }
    showRecords($("#test-samples"),["F"]);
    const buttons = development.map((group,index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "第 "+(index+1)+" 折";
      button.addEventListener("click",() => showFold(index));
      return button;
    });
    $("#fold-controls").replaceChildren(...buttons);
    function showFold(index){
      const validation = development[index];
      const training = development.filter(group => group !== validation);
      selectButton(buttons,buttons[index]);
      showRecords($("#train-samples"),training);
      showRecords($("#validation-samples"),[validation]);
      $("#split-note").textContent = "本折用 "+training.join("、")+" 拟合预处理器和模型，再对 "+validation+" 做预测并评分。五折结束时，每个开发组都恰好做过一次验证。";
    }
    showFold(0);
  }
  function geometryDemo(){
    const canvas=$("#geometry"), input=$("#top-base"), buttons=$$("[data-pair]");
    let paired=false;
    function render(){
      const a=Number(input.value),b=8,h=4,area=(a+b)*h/2;
      $("#base-value").textContent=String(a);
      $("#area").textContent=paired?"矩形面积为 ("+a+" + 8) × 4 = "+(area*2)+"。一个梯形占一半，面积为 "+area+"。":"上底 "+a+"，下底 8，高 4。这个梯形的面积是 "+area+"。";
      canvas.setAttribute("aria-label",$("#area").textContent);
      const w=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
      if(!w||!H) return;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(H*dpr);
      const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);
      const scale=Math.min((w-46)/15,(H-53)/h),x=(w-(paired?a+b:b)*scale)/2,y=(H-h*scale)/2-2;
      const pt=(xx,yy)=>[x+xx*scale,y+yy*scale];
      for(let gx=10;gx<w;gx+=13)for(let gy=10;gy<H;gy+=13){ctx.fillStyle="#b8b8b2";ctx.fillRect(gx,gy,1,1)}
      function poly(coords,shade){
        ctx.beginPath();coords.map(([xx,yy])=>pt(xx,yy)).forEach(([xx,yy],i)=>i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy));ctx.closePath();
        ctx.fillStyle=shade;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle="#262625";ctx.stroke();
      }
      poly([[0,h],[b,h],[a,0],[0,0]],"#92938e");
      if(paired) poly([[a+b,0],[a,0],[b,h],[a+b,h]],"#c1c2b9");
      ctx.font="12px Consolas, monospace";ctx.fillStyle="#232322";ctx.textAlign="center";
      ctx.fillText("a = "+a,...pt(a/2,-.24));ctx.fillText("b = 8",x+b*scale/2,y+h*scale+17);
      ctx.save();ctx.translate(x-7,y+h*scale/2);ctx.rotate(-Math.PI/2);ctx.fillText("h = 4",0,0);ctx.restore();
    }
    buttons.forEach(b=>b.addEventListener("click",()=>{paired=b.dataset.pair==="pair";selectButton(buttons,b);render()}));
    input.addEventListener("input",render);
    const observer=new ResizeObserver(render);observer.observe(canvas);render();
    return ()=>observer.disconnect();
  }
  const dialog=$("#project-dialog"), order=Object.keys(projects);
  let opener=null,cleanup=null;
  function showProject(key){
    if(cleanup) cleanup();cleanup=null;
    const project=projects[key];
    $("#dialog-index").textContent="PROJECT "+project.number+" / "+project.english;
    $("#dialog-content").innerHTML=`<h2 class="dialog-title" id="dialog-title">${project.title}</h2><p class="dialog-intro">${project.intro}</p>
      <div class="pills">${project.skills.map(s=>"<span>"+s+"</span>").join("")}</div><section class="demo">${project.demo}</section>
      ${projectSources(project)}
      <div class="dialog-bottom"><button type="button" id="next-project">下一个作品</button></div>`;
    if(!dialog.open){dialog.showModal();document.body.classList.add("modal-open")}
    dialog.scrollTop=0;$("#close-dialog").focus({preventScroll:true});
    if(key==="ai") aiDemo();else if(key==="research") researchDemo();else cleanup=geometryDemo();
    $("#next-project").addEventListener("click",()=>showProject(order[(order.indexOf(key)+1)%order.length]));
  }
  $$("[data-open]").forEach(b=>b.addEventListener("click",()=>{opener=b;showProject(b.dataset.open)}));
  $("#close-dialog").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog) return;
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) dialog.close();
  });
  dialog.addEventListener("close",()=>{if(cleanup) cleanup();cleanup=null;document.body.classList.remove("modal-open");opener?.focus({preventScroll:true})});
})();
