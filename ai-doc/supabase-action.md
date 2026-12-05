1. When a table changes

Generate the migration
> npx supabase db schema declarative sync -f <migration name> --no-apply

Preview then apply it locally
> npx supabase migration up

Then regenerate supabase types
> npx supabase gen types typescript\
   --local \
   --schema public,qbase,session \
   > lib/supabase/database.types.ts

> npx oxfmt lib/supabase/database.types.ts

Then typecheck with
> npx tsc --noEmit