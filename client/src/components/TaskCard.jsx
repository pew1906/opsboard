const isOverdue = (t) => t.dueDate && t.status !== 'done' && new Date(t.dueDate) < new Date();

export default function TaskCard({ task, onOpen, onDragStart }) {
  return (
    <article
      className={`card priority-${task.priority}`}
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onClick={() => onOpen(task)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(task)}
    >
      <h4>{task.title}</h4>
      <div className="card-meta">
        <span className={`tag ${task.priority}`}>{task.priority}</span>
        {task.dueDate && (
          <span className={isOverdue(task) ? 'due overdue' : 'due'}>
            {isOverdue(task) ? 'Overdue ' : 'Due '}
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
      </div>
      <small>{task.assignee ? task.assignee.name : 'Unassigned'}</small>
    </article>
  );
}
