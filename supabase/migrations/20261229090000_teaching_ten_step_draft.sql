-- Staged migration. No data, existing results, or IDs are altered.
-- Deploy only after the approved bank is supplied by the academic team.
begin;
alter table public.geti_advanced_exam_attempts drop constraint geti_advanced_exam_attempts_kind_check;
alter table public.geti_advanced_exam_attempts add constraint geti_advanced_exam_attempts_kind_check check (kind in ('english proficiency','expert','teaching:tefl:200','teaching:tefl:250','teaching:tefl:300','teaching:tefl:420','teaching:tesol:200','teaching:tesol:250','teaching:tesol:300','teaching:tesol:420','teaching:teyl:200','teaching:teyl:250','teaching:teyl:300','teaching:teyl:420','teaching:tesl teaching english as a second language:200','teaching:tesl teaching english as a second language:250','teaching:tesl teaching english as a second language:300','teaching:tesl teaching english as a second language:420','teaching:teal teaching english as an additional language:200','teaching:teal teaching english as an additional language:250','teaching:teal teaching english as an additional language:300','teaching:teal teaching english as an additional language:420','teaching:toefl preparation teaching certificate:200','teaching:toefl preparation teaching certificate:250','teaching:toefl preparation teaching certificate:300','teaching:toefl preparation teaching certificate:420','teaching:classroom management certificate:200','teaching:classroom management certificate:250','teaching:classroom management certificate:300','teaching:classroom management certificate:420','teaching:teaching english to adults certificate:200','teaching:teaching english to adults certificate:250','teaching:teaching english to adults certificate:300','teaching:teaching english to adults certificate:420','teaching:early childhood education:200','teaching:early childhood education:250','teaching:early childhood education:300','teaching:early childhood education:420','teaching:teaching methodology:200','teaching:teaching methodology:250','teaching:teaching methodology:300','teaching:teaching methodology:420','teaching:educational psychology:200','teaching:educational psychology:250','teaching:educational psychology:300','teaching:educational psychology:420','teaching:applied linguistics:200','teaching:applied linguistics:250','teaching:applied linguistics:300','teaching:applied linguistics:420','teaching:online course creation:200','teaching:online course creation:250','teaching:online course creation:300','teaching:online course creation:420','teaching:instructional design:200','teaching:instructional design:250','teaching:instructional design:300','teaching:instructional design:420','teaching:learning management systems:200','teaching:learning management systems:250','teaching:learning management systems:300','teaching:learning management systems:420'));
alter table public.geti_advanced_question_sets drop constraint geti_advanced_question_sets_kind_check;
alter table public.geti_advanced_question_sets add constraint geti_advanced_question_sets_kind_check check (kind in ('english proficiency','expert','teaching:tefl','teaching:tesol','teaching:teyl','teaching:tesl teaching english as a second language','teaching:teal teaching english as an additional language','teaching:toefl preparation teaching certificate','teaching:classroom management certificate','teaching:teaching english to adults certificate','teaching:early childhood education','teaching:teaching methodology','teaching:educational psychology','teaching:applied linguistics','teaching:online course creation','teaching:instructional design','teaching:learning management systems'));
-- A bank cannot be changed after an attempt has started, because answer positions
-- are deterministic by candidate, bank and step. A future edition needs a new version.
create function public.geti_protect_teaching_bank_v1() returns trigger language plpgsql set search_path = '' as $$
begin
 if old.kind like 'teaching:%' and exists (
   select 1 from public.geti_advanced_exam_attempts a
   where a.kind in (old.kind||':200',old.kind||':250',old.kind||':300',old.kind||':420')
 ) then
   if tg_op='DELETE' then raise exception 'Teaching examination bank is already in use'; end if;
   if new is distinct from old then raise exception 'Teaching examination bank is already in use'; end if;
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
revoke execute on function public.geti_protect_teaching_bank_v1() from public, anon, authenticated;
create trigger geti_teaching_bank_immutable before update or delete on public.geti_advanced_question_sets
for each row execute function public.geti_protect_teaching_bank_v1();
commit;
