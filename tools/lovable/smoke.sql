BEGIN;
INSERT INTO auth.users(id) VALUES ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.role='authenticated';
SET LOCAL request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
UPDATE public.profiles SET name='Test cook' WHERE id=auth.uid();
DO $$ BEGIN IF (SELECT count(*) FROM public.profiles WHERE NOT has_access AND name='Test cook') <> 1 THEN RAISE EXCEPTION 'signup profile failed'; END IF; END $$;
INSERT INTO public.recipes(recipe_name,ingredients,instructions,servings) VALUES ('Rice','1 cup rice','Cook','2');
SELECT public.replace_meal_plan(current_date,'Dinner',(SELECT id FROM public.recipes LIMIT 1));
UPDATE public.meal_plans SET batch=jsonb_build_object('portions',2,'packed',1,'actual',0,'lunch',current_date+1);
INSERT INTO public.shopping_items(week_start,item_key,label) VALUES (current_date,'rice','1 cup rice');
DO $$ BEGIN
 IF (SELECT count(*) FROM public.meal_plans WHERE batch->>'packed'='1')<>1 THEN RAISE EXCEPTION 'missing portion record'; END IF;
 BEGIN
 UPDATE public.profiles SET has_access=true;
 RAISE EXCEPTION 'billing mutation allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SET LOCAL request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
DO $$ BEGIN
 IF EXISTS(SELECT FROM public.recipes) OR EXISTS(SELECT FROM public.meal_plans) OR EXISTS(SELECT FROM public.profiles WHERE id != auth.uid()) OR EXISTS(SELECT FROM public.shopping_items) THEN RAISE EXCEPTION 'cross account access'; END IF;
END $$;
ROLLBACK;
