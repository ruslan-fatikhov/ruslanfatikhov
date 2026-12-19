(() => {
  const root = document.querySelector('.kazan-tram-page');
  if (!root) return;
  const notes = [
    'Старый центр, где город начинается у стен Кремля.',
    'Вода, набережная и короткая пауза посреди маршрута.',
    'Место, где промышленная история встречается с новой Казанью.',
    'Финальная остановка — город продолжается за пределами линии.'
  ];
  const buttons = [...root.querySelectorAll('[data-stop]')];
  const note = root.querySelector('[data-route-note]');
  buttons.forEach((button) => button.addEventListener('click', () => {
    const index = Number(button.dataset.stop);
    buttons.forEach((item) => item.classList.toggle('is-active', item === button));
    root.querySelectorAll('.kazan-tram__route-line span').forEach((item, i) => item.classList.toggle('is-active', i <= index));
    note.textContent = notes[index];
  }));
})();
