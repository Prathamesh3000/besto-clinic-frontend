import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTenant, listPlans } from '../api';
import { Spinner } from '../components/shared';
import { ArrowLeft, Save, Building2, MapPin, UserCog, Info } from 'lucide-react';

/**
 * Create Tenant - the "Add Tenant" destination from the tenant list.
 *
 * This route previously did not exist, so /platform/tenants/new fell through to
 * the tenants/:slug detail route, which fetched a tenant literally named "new"
 * and answered 404 "Tenant not found".
 */

const SLUG_MAX = 60;

/** Mirrors the server's slug rule: lowercase letters, digits and hyphens only. */
function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, SLUG_MAX);
}

const inputCls = 'w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500';
const labelCls = 'block text-sm text-neutral-900/60 mb-1';
const cardCls = 'bg-white rounded-2xl border border-neutral-300/60 p-6 space-y-4';

function Field({ id, label, required, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-neutral-900/40">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function TenantCreate() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: 'error' });
  const [errors, setErrors] = useState({});
  // Once the slug is edited by hand, typing in Name must stop overwriting it.
  const [slugTouched, setSlugTouched] = useState(false);

  const [form, setForm] = useState({
    name: '', slug: '', email: '', phone: '', plan: '',
    address: { street: '', locality: '', city: '', state: '', zipCode: '', country: 'IN' },
    superAdmin: { name: '', email: '', phone: '' },
  });

  useEffect(() => {
    listPlans({})
      .then((res) => setPlans(Array.isArray(res.data) ? res.data : res.data?.items || []))
      .catch(() => setPlans([]))
      .finally(() => setPlansLoading(false));
  }, []);

  const set = (path, value) => {
    setForm((f) => {
      const [head, tail] = path.split('.');
      return tail ? { ...f, [head]: { ...f[head], [tail]: value } } : { ...f, [head]: value };
    });
    setErrors((e) => ({ ...e, [path]: undefined }));
  };

  const handleName = (value) => {
    set('name', value);
    if (!slugTouched) set('slug', slugify(value));
  };

  /** Client-side mirror of createTenantSchema, so mistakes surface per field. */
  const validate = () => {
    const e = {};
    const email = /^\S+@\S+\.\S+$/;

    if (!form.name.trim()) e.name = 'Clinic name is required';
    else if (form.name.length > 200) e.name = 'Must be 200 characters or fewer';

    if (!form.slug.trim()) e.slug = 'Slug is required';
    else if (!/^[a-z0-9-]+$/.test(form.slug)) e.slug = 'Only lowercase letters, numbers and hyphens';
    else if (form.slug.length > SLUG_MAX) e.slug = `Must be ${SLUG_MAX} characters or fewer`;

    if (!form.email.trim()) e.email = 'Clinic email is required';
    else if (!email.test(form.email)) e.email = 'Enter a valid email address';

    if (!form.superAdmin.name.trim()) e['superAdmin.name'] = 'Super admin name is required';
    if (!form.superAdmin.email.trim()) e['superAdmin.email'] = 'Super admin email is required';
    else if (!email.test(form.superAdmin.email)) e['superAdmin.email'] = 'Enter a valid email address';

    const country = form.address.country.trim();
    if (country && country.length !== 2) e['address.country'] = 'Use the 2-letter code, e.g. IN';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setMsg({ text: '', type: 'error' });
    if (!validate()) {
      setMsg({ text: 'Please correct the highlighted fields.', type: 'error' });
      return;
    }

    // The server rejects empty strings on the optional address fields - they are
    // plain Joi strings with no .allow('') - so send only what was filled in,
    // and omit the address entirely when the whole block is blank.
    const address = Object.fromEntries(
      Object.entries(form.address)
        .map(([k, v]) => [k, v.trim()])
        .filter(([, v]) => v !== ''),
    );

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      plan: form.plan || null,
      superAdmin: {
        name: form.superAdmin.name.trim(),
        email: form.superAdmin.email.trim(),
        phone: form.superAdmin.phone.trim() || null,
      },
      ...(Object.keys(address).length > 0 ? { address } : {}),
    };

    setSaving(true);
    try {
      const res = await createTenant(payload);
      const slug = res.data?.tenant?.slug || payload.slug;
      setMsg({ text: `Tenant created. Provisioning ${slug} in the background...`, type: 'success' });
      setTimeout(() => navigate(`/platform/tenants/${slug}`), 1200);
    } catch (err) {
      setMsg({ text: err.message || 'Failed to create tenant', type: 'error' });
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/platform/tenants')}
            className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-900/60 transition shrink-0"
            aria-label="Back to tenants"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xl font-bold font-display text-neutral-900 truncate">Create Tenant</h2>
            <p className="text-sm text-neutral-900/40 mt-0.5">Register a new clinic and its super admin</p>
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="shrink-0 flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
        >
          <Save className="h-4 w-4" /> {saving ? 'Creating...' : 'Create Tenant'}
        </button>
      </div>

      {msg.text && (
        <div className={`px-4 py-2.5 rounded-lg text-sm ${msg.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Clinic */}
          <div className={cardCls}>
            <h3 className="font-semibold font-display text-neutral-900 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary-600" /> Clinic Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="t-name" label="Clinic Name" required error={errors.name}>
                <input
                  id="t-name" value={form.name} onChange={(e) => handleName(e.target.value)}
                  className={inputCls} placeholder="Jathar Clinic (Dental)"
                />
              </Field>
              <Field
                id="t-slug" label="Slug" required error={errors.slug}
                hint="Used in the tenant URL and database name. Cannot be changed later."
              >
                <input
                  id="t-slug" value={form.slug}
                  onChange={(e) => { setSlugTouched(true); set('slug', e.target.value); }}
                  className={`${inputCls} font-mono`} placeholder="jathar-dental"
                />
              </Field>
              <Field id="t-email" label="Clinic Email" required error={errors.email}>
                <input
                  id="t-email" type="email" value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  className={inputCls} placeholder="contact@jathardental.in"
                />
              </Field>
              <Field id="t-phone" label="Clinic Phone">
                <input
                  id="t-phone" value={form.phone} onChange={(e) => set('phone', e.target.value)}
                  className={inputCls} placeholder="+91 98765 43210"
                />
              </Field>
            </div>
          </div>

          {/* Address */}
          <div className={cardCls}>
            <h3 className="font-semibold font-display text-neutral-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary-600" /> Address
              <span className="text-xs font-normal text-neutral-900/40">optional</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="a-street" label="Street">
                <input id="a-street" value={form.address.street} onChange={(e) => set('address.street', e.target.value)} className={inputCls} />
              </Field>
              <Field id="a-locality" label="Locality">
                <input id="a-locality" value={form.address.locality} onChange={(e) => set('address.locality', e.target.value)} className={inputCls} />
              </Field>
              <Field id="a-city" label="City">
                <input id="a-city" value={form.address.city} onChange={(e) => set('address.city', e.target.value)} className={inputCls} />
              </Field>
              <Field id="a-state" label="State">
                <input id="a-state" value={form.address.state} onChange={(e) => set('address.state', e.target.value)} className={inputCls} />
              </Field>
              <Field id="a-zip" label="Zip Code">
                <input id="a-zip" value={form.address.zipCode} onChange={(e) => set('address.zipCode', e.target.value)} className={inputCls} />
              </Field>
              <Field id="a-country" label="Country" error={errors['address.country']} hint="2-letter code">
                <input
                  id="a-country" value={form.address.country} maxLength={2}
                  onChange={(e) => set('address.country', e.target.value.toUpperCase())}
                  className={`${inputCls} font-mono`}
                />
              </Field>
            </div>
          </div>

          {/* Super admin */}
          <div className={cardCls}>
            <h3 className="font-semibold font-display text-neutral-900 flex items-center gap-2">
              <UserCog className="h-4 w-4 text-primary-600" /> Super Admin
            </h3>
            <p className="text-xs text-neutral-900/50 -mt-1">
              The first account for this clinic. Its password is generated during provisioning
              and shown on the tenant page once provisioning completes.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="sa-name" label="Full Name" required error={errors['superAdmin.name']}>
                <input
                  id="sa-name" value={form.superAdmin.name}
                  onChange={(e) => set('superAdmin.name', e.target.value)}
                  className={inputCls} placeholder="Dr. Sandeep Jathar"
                />
              </Field>
              <Field id="sa-email" label="Email" required error={errors['superAdmin.email']}>
                <input
                  id="sa-email" type="email" value={form.superAdmin.email}
                  onChange={(e) => set('superAdmin.email', e.target.value)}
                  className={inputCls} placeholder="dr.sandeep@jathardental.in"
                />
              </Field>
              <Field id="sa-phone" label="Phone">
                <input
                  id="sa-phone" value={form.superAdmin.phone}
                  onChange={(e) => set('superAdmin.phone', e.target.value)}
                  className={inputCls} placeholder="+91 98765 43210"
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className={cardCls}>
            <h3 className="font-semibold font-display text-neutral-900">Plan</h3>
            {plansLoading ? (
              <Spinner />
            ) : plans.length === 0 ? (
              <p className="text-sm text-neutral-900/50">
                No plans are defined yet. This tenant will start on{' '}
                <span className="font-mono">free</span> with a trial subscription; you can
                assign a plan later from its detail page.
              </p>
            ) : (
              <Field id="t-plan" label="Starting Plan" hint="Leave blank to start on the free trial.">
                <select id="t-plan" value={form.plan} onChange={(e) => set('plan', e.target.value)} className={inputCls}>
                  <option value="">No plan (free trial)</option>
                  {plans.map((p) => (
                    <option key={p._id || p.slug} value={p.slug}>{p.name}</option>
                  ))}
                </select>
              </Field>
            )}
          </div>

          <div className="bg-primary-50 border border-primary-100 rounded-2xl p-5">
            <h3 className="font-semibold font-display text-primary-900 flex items-center gap-2 text-sm">
              <Info className="h-4 w-4" /> What happens next
            </h3>
            <ol className="mt-3 space-y-2 text-xs text-primary-900/70 list-decimal list-inside">
              <li>The clinic record is created with status <span className="font-medium">pending</span>.</li>
              <li>A dedicated database is provisioned in the background.</li>
              <li>The super admin account is created and its password issued.</li>
              <li>You activate the tenant from its detail page once provisioning succeeds.</li>
            </ol>
          </div>
        </div>
      </div>
    </form>
  );
}
