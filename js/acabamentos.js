// Códigos e cores do mostruário em PDF (ferramentas/recortar_cordas.py tira as fotos e as cores dele).
const CORDAS = ["250", "251", "252", "253", "254", "255", "270", "271", "272", "274", "275", "276"];
const TINTAS = [
  ["Terracota", "#936747"], ["Jade", "#929272"], ["Areia", "#DAD4C0"], ["Marrom", "#190E03"],
  ["Preto", "#000000"], ["Fendi", "#7D755D"], ["Cinza", "#3E4443"], ["Bordô", "#5B424C"],
];

const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");
const modal = document.querySelector(".modal");
const molde = document.querySelector("#molde");

function fotoDaCorda(codigo) {
  const foto = document.createElement("picture");
  const tamanhos = "(min-width: 70rem) 28rem, (min-width: 40rem) 42vw, 80vw";
  const opcoes = tipo => [600, 1200].map(l => `img/corda-${codigo}-${l}.${tipo} ${l}w`).join(", ");
  const avif = Object.assign(document.createElement("source"), { type: "image/avif", sizes: tamanhos, srcset: opcoes("avif") });
  const img = Object.assign(document.createElement("img"), { loading: "lazy", alt: "", width: 1200, height: 1200, sizes: tamanhos, srcset: opcoes("webp") });
  img.src = `img/corda-${codigo}-600.webp`;
  foto.append(avif, img);
  return foto;
}

function criarCartao(rotulo, nome, cor) {
  const cartao = document.createElement("button");
  cartao.type = "button";
  cartao.className = cor ? "amostra tinta" : "amostra";
  cartao.append(molde.content.cloneNode(true));
  const [texto, forte] = cartao.querySelector(".legenda").children;
  texto.textContent = rotulo;
  forte.textContent = nome;
  if (cor) cartao.style.setProperty("--cor", cor);
  else cartao.querySelector(".quadro-amostra").append(fotoDaCorda(nome));
  cartao.addEventListener("click", () => abrir(cartao, cor ? "Tinta epóxi" : "Corda náutica, código", nome, cor));
  if (!cor) porAgua(cartao);
  const item = document.createElement("li");
  item.append(cartao);
  return item;
}

/* ---------- Modal: o cartão clicado cresce até o centro da tela ---------- */
const grande = modal.querySelector(".amostra");
let origem = null;

function animar(mudar) {
  if (!document.startViewTransition || menosMovimento.matches) return mudar();
  return document.startViewTransition(mudar).finished;
}

async function abrir(cartao, rotulo, nome, cor) {
  const [texto, forte] = modal.querySelector("h2").children;
  texto.textContent = rotulo;
  forte.textContent = nome;
  grande.classList.toggle("tinta", Boolean(cor));
  grande.style.setProperty("--cor", cor ?? "");
  const quadro = grande.querySelector(".quadro-amostra");
  quadro.replaceChildren();
  const pequena = cartao.querySelector("img");
  if (pequena) {
    const img = Object.assign(new Image(), { alt: `Corda náutica ${nome}`, width: 1200, height: 1200, src: pequena.currentSrc });
    quadro.append(img);
    // começa com a foto que já está na tela e troca pela grande quando ela chegar
    const nitida = Object.assign(new Image(), { src: pequena.currentSrc.replace("-600.", "-1200.") });
    nitida.decode().then(() => { img.src = nitida.src; }).catch(() => {});
    await img.decode().catch(() => {});
  }
  if (modal.open) return;
  origem = cartao;
  cartao.style.viewTransitionName = "amostra";
  animar(() => { cartao.style.viewTransitionName = ""; modal.showModal(); });
}

async function fechar() {
  if (!modal.open) return;
  const cartao = origem;
  await animar(() => { modal.close(); cartao.style.viewTransitionName = "amostra"; });
  cartao.style.viewTransitionName = "";
}
modal.querySelector(".fechar").addEventListener("click", fechar);
modal.addEventListener("cancel", e => { e.preventDefault(); fechar(); }); // Esc e o "voltar" do Android
modal.addEventListener("click", e => { if (e.target === modal) fechar(); }); // clique fora do cartão

/* ---------- Água: o ponteiro empurra uma superfície em miniatura e as ondas correm por ela ---------- */
const CELULA = 3; // px de tela por ponto da água
const PASSO = 1000 / 60;

function porAgua(el) {
  let tela, pincel, imagem, largura, altura, agora, antes;
  let rodando = false, relogio = 0, ultimo = null;

  function preparar() {
    const l = Math.ceil(el.clientWidth / CELULA), a = Math.ceil(el.clientHeight / CELULA);
    if (tela && l === largura && a === altura) return;
    if (!tela) {
      tela = document.createElement("canvas");
      tela.className = "agua";
      el.prepend(tela);
      pincel = tela.getContext("2d");
    }
    [tela.width, tela.height] = [largura, altura] = [l, a];
    agora = new Float32Array(l * a);
    antes = new Float32Array(l * a);
    imagem = pincel.createImageData(l, a);
  }

  function empurrar(cx, cy, forca, raio) {
    for (let y = Math.max(1, Math.ceil(cy - raio)); y <= Math.min(altura - 2, cy + raio); y++)
      for (let x = Math.max(1, Math.ceil(cx - raio)); x <= Math.min(largura - 2, cx + raio); x++) {
        const d = ((x - cx) ** 2 + (y - cy) ** 2) / raio ** 2;
        if (d < 1) agora[y * largura + x] -= forca * (1 - d) ** 2;
      }
  }

  function ondular() {
    let maior = 0;
    for (let y = 1; y < altura - 1; y++)
      for (let x = 1, i = y * largura + 1; x < largura - 1; x++, i++) {
        const v = ((agora[i - 1] + agora[i + 1] + agora[i - largura] + agora[i + largura]) / 2 - antes[i]) * .962;
        antes[i] = v;
        maior = Math.max(maior, Math.abs(v));
      }
    [agora, antes] = [antes, agora];
    return maior;
  }

  // Luz vinda do alto à esquerda: a encosta virada para ela brilha, a outra escurece
  function pintar() {
    const p = imagem.data;
    for (let y = 1; y < altura - 1; y++)
      for (let x = 1, i = y * largura + 1; x < largura - 1; x++, i++) {
        const luz = agora[i + 1] - agora[i - 1] + agora[i + largura] - agora[i - largura];
        const j = i * 4;
        if (luz > 0) { p[j] = p[j + 1] = p[j + 2] = 255; p[j + 3] = Math.min(220, luz * 230); }
        else { p[j] = 92; p[j + 1] = 52; p[j + 2] = 20; p[j + 3] = Math.min(110, -luz * 85); }
      }
    pincel.putImageData(imagem, 0, 0);
  }

  function quadro(t) {
    relogio = Math.max(relogio, t - 4 * PASSO);
    let maior = 1;
    while (relogio < t) { maior = ondular(); relogio += PASSO; }
    pintar();
    if (maior > .02) return requestAnimationFrame(quadro);
    rodando = false;
    agora.fill(0); antes.fill(0);
    pincel.clearRect(0, 0, largura, altura);
  }
  function acordar() {
    if (rodando) return;
    rodando = true;
    relogio = performance.now();
    requestAnimationFrame(quadro);
  }
  function ponto(e) {
    const r = el.getBoundingClientRect();
    return [(e.clientX - r.left) / CELULA, (e.clientY - r.top) / CELULA];
  }

  el.addEventListener("pointermove", e => {
    if (menosMovimento.matches) return;
    preparar();
    const [x, y] = ponto(e);
    const [x0, y0] = ultimo ?? [x, y];
    const distancia = Math.hypot(x - x0, y - y0);
    const n = Math.min(40, Math.ceil(distancia / 2));
    for (let k = 1; k <= n; k++) empurrar(x0 + (x - x0) * k / n, y0 + (y - y0) * k / n, .13, 8);
    ultimo = [x, y];
    if (n) acordar();
  });
  el.addEventListener("pointerleave", () => { ultimo = null; });
  el.addEventListener("pointerdown", e => {
    if (menosMovimento.matches) return;
    preparar();
    empurrar(...ponto(e), .9, 12);
    acordar();
  });
}

porAgua(grande);
document.querySelector("#cordas .grade").append(...CORDAS.map(c => criarCartao("Código", c)));
document.querySelector("#tintas .grade").append(...TINTAS.map(([nome, cor]) => criarCartao("Cor", nome, cor)));
