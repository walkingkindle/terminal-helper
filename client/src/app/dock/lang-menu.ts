import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal } from '@angular/core';
import { findLanguage, LANGUAGE_MAX, LANGUAGES, languageColor } from '../core/languages';
import { Settings } from '../core/settings';
import { Icon } from '../ui/icon';

/** The programming-language chip in the composer (code mode) and its popover. */
@Component({
  selector: 'app-lang-menu',
  imports: [Icon],
  templateUrl: './lang-menu.html',
  styleUrls: ['./env-menu.css', './lang-menu.css'],
  host: {
    '(document:pointerdown)': 'onDocumentPointer($event)',
    '(keydown.escape)': 'close()',
  },
})
export class LangMenu {
  protected readonly settings = inject(Settings);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly isOpen = signal(false);
  protected readonly languages = LANGUAGES;
  protected readonly max = LANGUAGE_MAX;
  protected readonly color = languageColor;
  /** Typing a language that isn't in the list. */
  protected readonly custom = signal(false);
  /** What the "Other" field shows: the current language when it's one typed in by hand. */
  protected readonly customValue = computed(() =>
    findLanguage(this.settings.language()) ? '' : this.settings.language(),
  );

  open() {
    this.custom.set(!findLanguage(this.settings.language()));
    this.isOpen.set(true);
  }

  close() {
    this.isOpen.set(false);
  }

  protected toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }

  protected pick(name: string) {
    this.settings.language.set(name);
    this.custom.set(false);
    this.close();
  }

  protected other() {
    this.custom.set(true);
    afterNextRender(() => this.host.querySelector<HTMLInputElement>('.custom-lang')?.focus(), {
      injector: this.injector,
    });
  }

  protected setCustom(value: string) {
    const name = value.trim().slice(0, LANGUAGE_MAX);
    if (name) this.settings.language.set(name);
  }

  protected onCustomKey(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.close();
    }
  }

  protected onDocumentPointer(event: PointerEvent) {
    if (this.isOpen() && !this.host.contains(event.target as Node)) this.close();
  }
}
