import { Injectable, inject } from "@angular/core";
import { FormBuilder, FormControl, Validators } from "@angular/forms";
import { ConcertForm } from "../models/concert-form-model";
import { ConcertCreate } from "../../../models/concert-model";
import { concertType } from "../../../models/enum/concertType";

/** Lien http(s) uniquement (bloque javascript:, data:, ...). */
export const HTTPS_URL_PATTERN = /^https?:\/\/[^\s<>"']+$/i;

@Injectable({ providedIn: 'root' })
export class ConcertFormService {
    private fb = inject(FormBuilder);

    public createForm(initial: Partial<ConcertCreate>): ConcertForm {
        return this.fb.nonNullable.group({
            title: [initial.title ?? '', [Validators.required, Validators.maxLength(150)]],
            description: this.fb.array(
                initial.description?.map(d => this.createDescriptionControl(d))
                ?? [this.createDescriptionControl()],
                [Validators.required]
            ),
            date: [initial.date ?? '', [Validators.required]],
            city: [initial.city ?? '', [Validators.required, Validators.maxLength(100)]],
            address: [initial.address ?? '', [Validators.required, Validators.maxLength(255)]],
            link_maps: [initial.link_maps ?? '', [Validators.required, Validators.maxLength(500), Validators.pattern(HTTPS_URL_PATTERN)]],
            time: [initial.time ?? '', [Validators.required]],
            // La valeur envoyée à l'API est la clé de l'enum (ex : SOIREE)
            type: [initial.type ?? ('SOIREE' as concertType), [Validators.required]]
        });
    }

    public createDescriptionControl(value = ''): FormControl<string> {
        return this.fb.nonNullable.control(value, [
            Validators.required,
            Validators.maxLength(255)
        ]);
    }
}
