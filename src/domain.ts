import {z} from 'zod';
export const roles=['admin','editor','viewer'] as const;
export const statuses=['active','suspended'] as const;
export const identities=[
 {id:'morgan',name:'Morgan Lee',email:'morgan@example.com'},
 {id:'jordan',name:'Jordan Kim',email:'jordan@example.com'},
 {id:'taylor',name:'Taylor Reed',email:'taylor@example.com'},
 {id:'sam',name:'Sam Rivera',email:'sam@example.com'}
] as const;
export const idSchema=z.enum(['morgan','jordan','taylor','sam']);
export const roleSchema=z.enum(roles),statusSchema=z.enum(statuses);
const itemSchema=z.object({id:idSchema,role:roleSchema,status:statusSchema}).strict();
export const eventSchema=z.object({id:z.string().uuid(),subject:idSchema,kind:z.enum(['status','role']),from:z.string().max(20),to:z.string().max(20),at:z.iso.datetime()}).strict().refine(e=>e.kind==='role'?roleSchema.safeParse(e.from).success&&roleSchema.safeParse(e.to).success:statusSchema.safeParse(e.from).success&&statusSchema.safeParse(e.to).success);
export const snapshotSchema=z.object({revision:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER-1),identities:z.array(itemSchema).length(4),events:z.array(eventSchema).max(100)}).strict().refine(s=>new Set(s.identities.map(i=>i.id)).size===identities.length);
export type Role=z.infer<typeof roleSchema>;export type Status=z.infer<typeof statusSchema>;export type Identity=z.infer<typeof itemSchema>;export type Event=z.infer<typeof eventSchema>;export type Snapshot=z.infer<typeof snapshotSchema>;
export const storageKey='copper-threshold-react-v1';
export function initial():Snapshot{return {revision:0,identities:[{id:'morgan',role:'admin',status:'active'},{id:'jordan',role:'editor',status:'active'},{id:'taylor',role:'viewer',status:'suspended'},{id:'sam',role:'editor',status:'active'}],events:[]}}
export function change(snapshot:Snapshot,id:Identity['id'],kind:'role'|'status',to:Role|Status,at:string,uuid:string):Snapshot|null{
 const subject=snapshot.identities.find(i=>i.id===id);if(!subject)return null;
 if(kind==='role'&&!roleSchema.safeParse(to).success||kind==='status'&&!statusSchema.safeParse(to).success||subject[kind]===to)return null;
 const event={id:uuid,subject:id,kind,from:subject[kind],to,at};const next={revision:snapshot.revision+1,identities:snapshot.identities.map(i=>i.id===id?{...i,[kind]:to}:i),events:[event,...snapshot.events].slice(0,100)};
 const parsed=snapshotSchema.safeParse(next);return parsed.success?parsed.data:null;
}
export function readStored():{state:Snapshot;kind:'ok'|'missing'|'invalid'|'unavailable'}{
 let raw:string|null;try{raw=localStorage.getItem(storageKey)}catch{return {state:initial(),kind:'unavailable'}}if(raw===null)return {state:initial(),kind:'missing'};try{const value=snapshotSchema.safeParse(JSON.parse(raw));return value.success?{state:value.data,kind:'ok'}:{state:initial(),kind:'invalid'}}catch{return {state:initial(),kind:'invalid'}}
}
