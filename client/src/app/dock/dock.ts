import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AskStore } from '../core/ask-store';
import { ServerStatus } from '../core/server-status';
import { Settings } from '../core/settings';
import { SettingsDialogState } from '../topbar/settings-dialog';
import { Icon } from '../ui/icon';
import { HelpMode } from '../core/languages';
import { EnvMenu } from './env-menu';
import { LangMenu } from './lang-menu';
import { TurnView } from './turn';

/** The docked panel under the board: the conversation and the question box. */
@Component({
  selector: 'app-dock',
  imports: [EnvMenu, Icon, LangMenu, TurnView],
  templateUrl: './dock.html',
  styleUrl: './dock.css',
})
export class Dock {
  protected readonly ask = inject(AskStore);
  protected readonly settings = inject(Settings);
  protected readonly status = inject(ServerStatus);
  protected readonly settingsDialog = inject(SettingsDialogState);
  private readonly input = viewChild.required<ElementRef<HTMLTextAreaElement>>('input');
  private readonly thread = viewChild.required<ElementRef<HTMLElement>>('thread');
  protected readonly envMenu = viewChild(EnvMenu);
  protected readonly langMenu = viewChild(LangMenu);

  protected readonly draft = signal('');
  protected readonly code = computed(() => this.settings.mode() === 'code');
  protected readonly examples = computed(() =>
    this.code()
      ? [
          'read a file line by line',
          'sort a list of objects by a field',
          'make an HTTP GET request',
          'parse a JSON string',
          'format a date as YYYY-MM-DD',
        ]
      : [
          'print the working directory',
          'append a line to a file',
          'ssh into a Windows machine',
          'find files bigger than 100 MB',
          "what's using port 3000?",
        ],
  );
  protected readonly placeholder = computed(() =>
    this.code() ? `How do I… in ${this.settings.language()}` : 'How do I…',
  );

  /** Follow the answer as it streams, unless the user scrolled up to read something. */
  private followAnswer = true;

  constructor() {
    // Checked on load and after every answer. While something is wrong (server down, no provider set up)
    // it keeps checking, so the banner goes away by itself once that's fixed.
    effect((onCleanup) => {
      if (this.ask.busy()) return;
      let stopped = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const check = async () => {
        const health = await this.status.refresh();
        if (!stopped && !health?.ready) timer = setTimeout(check, 4000);
      };
      void check();
      onCleanup(() => {
        stopped = true;
        clearTimeout(timer);
      });
    });
    afterRenderEffect(() => {
      this.ask.turns();
      const thread = this.thread().nativeElement;
      if (this.followAnswer) thread.scrollTop = thread.scrollHeight;
    });
  }

  protected setMode(mode: HelpMode) {
    this.settings.mode.set(mode);
    this.focusInput();
  }

  focusInput() {
    this.input().nativeElement.focus();
  }

  protected submit() {
    if (!this.draft().trim()) return;
    this.ask.ask(this.draft());
    this.draft.set('');
    this.followAnswer = true;
    requestAnimationFrame(() => this.autosize());
  }

  protected askExample(question: string) {
    this.ask.ask(question);
    this.followAnswer = true;
  }

  protected onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.submit();
    }
  }

  protected onInput(value: string) {
    this.draft.set(value);
    this.autosize();
  }

  protected onScroll() {
    const thread = this.thread().nativeElement;
    this.followAnswer = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 40;
  }

  private autosize() {
    const area = this.input().nativeElement;
    area.style.height = 'auto';
    area.style.height = `${Math.min(area.scrollHeight, 160)}px`;
  }
}
