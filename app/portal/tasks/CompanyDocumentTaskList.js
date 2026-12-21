import Link from 'next/link';
import { companyDocumentTasks } from '../../../lib/company-documents';
import styles from './tasks.module.css';

export default async function CompanyDocumentTaskList({ access, canReadDocuments }) {
  const { tasks, error } = canReadDocuments ? await companyDocumentTasks(access) : { tasks: [] };
  const mine = tasks.filter(task =>
    (access.person && task.assignee === access.person.id) || task.assigneeUserId === access.user.id,
  );

  return <main className={styles.page}>
    <header className={styles.hero}>
      <p>{access.organization.name}</p>
      <h1>My Tasks &amp; Approvals</h1>
      {canReadDocuments && <Link href="/portal/documents" prefetch={false}>Document Control Centre</Link>}
    </header>
    <section className={styles.content} aria-labelledby="assigned-document-tasks">
      <h2 id="assigned-document-tasks">My document tasks</h2>
      {error ? <p role="alert">Your document tasks could not be loaded.</p>
        : mine.length ? <ul>{mine.map(task => <li key={task.id}>
            <Link href={task.href} prefetch={false}>{task.title}</Link>
            {task.due && <> · Due <time dateTime={task.due}>{task.due}</time></>}
          </li>)}</ul> : <p>You have no assigned document tasks in this workspace.</p>}
    </section>
  </main>;
}
