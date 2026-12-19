import {Ownership} from "./ownership";

export interface Area {
    id: string;
    name: string;
    weight: number;
    outcome: string;
    notes: string;
    ownership?: Ownership;
}

export function withOwnership(area: Area, ownership: Ownership): Area {
    const { ownership: _previous, ...rest } = area;
    if (ownership.memberIds.length === 0 && !ownership.handoverTo) return rest;
    return { ...rest, ownership };
}

