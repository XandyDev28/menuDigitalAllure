const cena = document.querySelector(".cena");
const ceu = cena.querySelector(".ceu");
const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");

let pedido = 0;
function atualizar() {
  pedido = 0;
  const curso = cena.offsetHeight - innerHeight;
  const p = menosMovimento.matches || curso <= 0 ? 0 : Math.min(1, Math.max(0, scrollY / curso));
  cena.style.setProperty("--p", p.toFixed(4));
}
const agendar = () => { pedido ||= requestAnimationFrame(atualizar); };
addEventListener("scroll", agendar, { passive: true });
addEventListener("resize", agendar);

// O céu só roda enquanto a cena aparece; se o celular bloquear o vídeo, fica a imagem parada.
let visivel = true;
function tocar() {
  if (visivel && !menosMovimento.matches) ceu.play().catch(() => {});
  else ceu.pause();
}
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; tocar(); }).observe(cena);
menosMovimento.addEventListener("change", () => { tocar(); agendar(); });
atualizar();
