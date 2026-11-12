import { useI18n } from '../i18n/useI18n.js';
import { useAuth } from '../auth-context.js';

export default function AdminPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  return <section aria-labelledby="admin-title" className="max-w-3xl">
    <p className="text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase dark:text-slate-400">{t('admin.eyebrow')}</p>
    <h1 id="admin-title" className="mt-2 text-3xl font-bold">{t('admin.title')}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('admin.description')}</p>
    <div className="app-panel mt-6 rounded-lg border p-5">
      <h2 className="text-base font-semibold">{t('admin.roles')}</h2>
      <ul aria-label={t('admin.roles')} className="mt-3 flex flex-wrap gap-2">
        {user.roles.map((role) => <li key={role} className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-brand-800 dark:bg-blue-950 dark:text-blue-200">{role}</li>)}
      </ul>
      <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('admin.scope')}</p>
    </div>
  </section>;
}
