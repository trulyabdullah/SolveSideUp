import type {Attempt,ReviewAction} from "../domain/review";
import type {LibraryEntry} from "../domain/library";
import {supabase} from "./supabase";

export type ReviewChange = {
 action: ReviewAction;
 targets: LibraryEntry[];
 date?: string;
 stage?: number;
 gaps?: number[];
};
export async function changeReviews(userId:string,change:ReviewChange){
 const {error}=await supabase.rpc("change_reviews",{
 p_owner:userId,p_action:change.action,
 p_targets:change.targets.map(({id,version})=>({id,version})),
 p_stage:change.stage,p_date:change.date||undefined,p_gaps:change.gaps,
 });
 if(error)throw error;
}
export async function loadHistory(userId:string){
 const rows:Attempt[]=[];
 for(let offset=0;;offset+=500){
 const {data,error}=await supabase.from("practice_events")
 .select("id,entry_id,practice_day,time_zone,kind,outcome,original_due_day")
 .eq("user_id",userId).order("logged_at",{ascending:false}).order("id").range(offset,offset+499).returns<Attempt[]>();
 if(error) throw error;
 rows.push(...data);
 if(data.length<500)return rows;
 }
}
