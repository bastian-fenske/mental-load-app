import {z} from "zod";
import {Project} from "../domain/project";
import {Category, TreeNode} from "../domain/tree";
import {Member} from "../domain/member";

export const FORMAT_VERSION = "0.1.0";

export type ProjectData = z.infer<typeof projectDataSchema>;

export function parseProjectData(data: unknown): ProjectData {
    const result = projectDataSchema.safeParse(data);
    if (!result.success) throw new ProjectFormatError(describeIssues(result.error));
    return result.data;
}

export function serializeProject(project: Project): string {
    const {members, children} = project;
    return JSON.stringify({version: FORMAT_VERSION, members, children}, null, 2);
}


const idSchema = z.string().uuid();

const memberSchema = z.object({id: idSchema, name: z.string().min(1)}).strict();


const ownershipSchema = z
    .object({
        memberIds: z.array(idSchema),
        handoverTo: z.array(idSchema).optional(),
    })
    .strict();

// The two node types are told apart by their keys: strict objects reject a Category with a weight
// and an Area with children, so the union is unambiguous.
const categorySchema: z.ZodType<Category> = z.lazy(() => z
    .object({
        id: idSchema,
        name: z.string().min(1),
        children: z.array(nodeSchema),
    })
    .strict(),
);

const nodeSchema: z.ZodType<TreeNode> = z.lazy(() => z.union([categorySchema, areaSchema]));

const areaSchema = z
    .object({
        id: idSchema,
        name: z.string().min(1),
        weight: z.number().finite().nonnegative(),
        outcome: z.string(),
        notes: z.string(),
        ownership: ownershipSchema.optional(),
    })
    .strict();

const projectDataSchema = z
    .object({
        version: z.literal(FORMAT_VERSION),
        members: z.array(memberSchema),
        children: z.array(nodeSchema),
    })
    .strict()
    .superRefine(checkIntegrity);


/** Rules a schema alone cannot express: unique ids and ownership that only refers to existing members. */
function checkIntegrity(project: { members: Member[]; children: TreeNode[] }, ctx: z.RefinementCtx): void {
    const seen = new Set<string>();
    const claim = (id: string): void => {
        if (seen.has(id)) ctx.addIssue({code: z.ZodIssueCode.custom, message: `Duplicate id: ${id}`});
        seen.add(id);
    };
    project.members.forEach(m => claim(m.id));
    const memberIds = new Set(project.members.map(m => m.id));

    const visit = (node: TreeNode): void => {
        claim(node.id);
        if ("children" in node) {
            node.children.forEach(visit);
            return;
        }
        const referenced = [...(node.ownership?.memberIds ?? []), ...(node.ownership?.handoverTo ?? [])];
        for (const id of referenced) {
            if (!memberIds.has(id)) ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `Unknown member ${id} in area ${node.id}`
            });
        }
    };
    project.children.forEach(visit);
}

function describeIssues(error: z.ZodError): string {
    const first = error.issues[0];
    if (!first) return "Invalid project data";
    const where = first.path.length > 0 ? ` at ${first.path.join(".")}` : "";
    const more = error.issues.length > 1 ? ` (+${error.issues.length - 1} more)` : "";
    return `${first.message}${where}${more}`;
}

export class ProjectFormatError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ProjectFormatError";
    }
}