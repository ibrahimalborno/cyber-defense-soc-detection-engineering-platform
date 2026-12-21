const choices = document.querySelectorAll('.choices button')
for (const choice of choices) {
  choice.addEventListener('click', () => {
    for (const button of choices) {
      const active = button === choice
      button.setAttribute('aria-pressed', String(active))
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active
    }
  })
}

if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('hide');observer.unobserve(e.target)}}))
 document.querySelectorAll('section').forEach(s=>{if(s.getBoundingClientRect().top>innerHeight){s.classList.add('hide');observer.observe(s)}})
}
