-- Storage validates the multipart File MIME, even when the upload header is octet-stream.
-- Match the document formats already accepted by the form and extension RLS policy.
begin;
update storage.buckets
set allowed_mime_types = array[
  'application/octet-stream', 'application/zip', 'application/x-zip-compressed',
  'application/pdf', 'text/plain', 'text/csv', 'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/x-gerber', 'application/gerber'
]
where id = 'pcb-files';
commit;
