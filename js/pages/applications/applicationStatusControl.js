import { el } from '../../lib/dom.js';
import { statusLabel } from '../../ui/statusBadge.js';

export function applicationStatusState(statuses, currentStatus) {
  const workStatuses = statuses.filter((status) => status !== 'cancelled');
  const currentIndex = currentStatus === 'cancelled' ? -1 : workStatuses.indexOf(currentStatus);

  return {
    cancelled: currentStatus === 'cancelled',
    steps: workStatuses.map((status, index) => ({
      status,
      current: status === currentStatus,
      completed: currentIndex >= 0 && index <= currentIndex,
    })),
  };
}

export function createApplicationStatusControl({ statuses, currentStatus, onChange }) {
  const state = applicationStatusState(statuses, currentStatus);
  const buttons = [];

  const steps = el(
    'ol',
    { class: 'application-status-steps', 'aria-label': 'Этапы заявки' },
    state.steps.map((step) => {
      const button = el(
        'button',
        {
          type: 'button',
          class: `application-status-step${step.current ? ' is-current' : ''}`,
          disabled: step.current,
          'aria-current': step.current ? 'step' : null,
          onclick: () => onChange(step.status),
        },
        [el('span', { class: 'application-status-dot', 'aria-hidden': 'true' }), el('span', { class: 'application-status-label' }, statusLabel(step.status))],
      );
      buttons.push({ button, current: step.current });

      return el('li', { class: `application-status-step-item${step.completed ? ' is-complete' : ''}` }, button);
    }),
  );

  const cancelButton = el(
    'button',
    {
      type: 'button',
      class: `application-status-cancel${state.cancelled ? ' is-current' : ''}`,
      disabled: state.cancelled,
      'aria-current': state.cancelled ? 'step' : null,
      onclick: () => onChange('cancelled'),
    },
    [el('span', { class: 'application-status-cancel-dot', 'aria-hidden': 'true' }), state.cancelled ? 'Заявка отменена' : 'Отменить заявку'],
  );
  buttons.push({ button: cancelButton, current: state.cancelled });

  const element = el('section', { class: 'application-status-panel' }, [
    el('h2', {}, 'Статус заявки'),
    el(
      'p',
      { class: 'application-status-hint' },
      state.cancelled ? 'Выберите этап, чтобы восстановить заявку.' : 'Нажмите на любой этап, чтобы изменить статус.',
    ),
    steps,
    el('div', { class: 'application-status-cancel-wrap' }, cancelButton),
  ]);

  return {
    element,
    setBusy(busy) {
      if (busy) element.setAttribute('aria-busy', 'true');
      else element.removeAttribute('aria-busy');
      buttons.forEach(({ button, current }) => {
        button.disabled = busy || current;
      });
    },
  };
}
