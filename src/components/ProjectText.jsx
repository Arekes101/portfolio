import { codeOf } from '../content.js';

/** What a project does, what it is made with, and where its code is. */
export default function ProjectText({ project, className = '' }) {
  return (
    <div className={`project-text ${className}`}>
      <p>{project.text}</p>
      <p className="project-stack">{project.stack}</p>
      <a href={codeOf(project)}>
        See the code<span className="sr-only"> of {project.name}</span>
      </a>
    </div>
  );
}
