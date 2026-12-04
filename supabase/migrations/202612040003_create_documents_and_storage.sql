-- Teacher English AI — Stage 5 Migration
-- Document Library table (`public.documents`) + Private Supabase Storage bucket (`teacher-documents`)
-- Strictly isolated per user via Row Level Security and Storage Policies.

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  course_id uuid references public.courses (id) on delete set null,
  topic_id uuid references public.topics (id) on delete set null,
  lesson_id uuid references public.lessons (id) on delete set null,
  title text not null default '',
  file_name text not null,
  file_type text not null
    check (file_type in ('PDF', 'DOCX', 'PPTX', 'TXT', 'JPG', 'PNG', 'WEBP')),
  file_size bigint not null check (file_size >= 0 and file_size <= 15728640),
  storage_path text not null default '',
  extracted_text text not null default '',
  summary text not null default '',
  page_count integer not null default 1,
  processing_status text not null default 'uploaded'
    check (processing_status in ('uploaded', 'processing', 'completed', 'failed')),
  error_message text,
  ai_suggested_classification jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_documents_user_created
  on public.documents (user_id, created_at desc);
create index if not exists idx_documents_user_subject
  on public.documents (user_id, subject_id);
create index if not exists idx_documents_user_type
  on public.documents (user_id, file_type);

drop trigger if exists on_documents_updated on public.documents;
create trigger on_documents_updated
  before update on public.documents
  for each row execute function public.set_updated_at_timestamp();

-- =============================================================================
-- Row Level Security (RLS) for `public.documents`
-- =============================================================================
alter table public.documents enable row level security;
alter table public.documents force row level security;

drop policy if exists "Users manage own documents" on public.documents;
create policy "Users manage own documents"
  on public.documents
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- Private Supabase Storage Bucket: `teacher-documents`
-- Path convention: `<user_id>/<document_id>_<sanitized_file_name>`
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'teacher-documents',
  'teacher-documents',
  false,
  15728640,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage Policies: every user can ONLY read/write/delete inside their own `<auth.uid()>/` folder.
drop policy if exists "Teachers can upload own documents" on storage.objects;
create policy "Teachers can upload own documents"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'teacher-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Teachers can read own documents" on storage.objects;
create policy "Teachers can read own documents"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'teacher-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Teachers can update own documents" on storage.objects;
create policy "Teachers can update own documents"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'teacher-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'teacher-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Teachers can delete own documents" on storage.objects;
create policy "Teachers can delete own documents"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'teacher-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
