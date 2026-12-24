import type { Bi } from "../i18n";

// The words of the sandbox's own screens («Начать сначала», app/admin/reset/page.sandbox.tsx), apart from every other
// screen's: only a sandbox build reads this file, so the release build carries none of them (the owner, c12).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const SANDBOX_UI = {
  arrives: b("Arrives", "Прибытие"),
  clearEveryFile: b("Clear every file", "Очистить все досье"),
  clearsEveryShipmentFileIn: b("Clears every shipment file in this sandbox.", "Удаляет все досье поставок в этой песочнице."),
  everyFile: b("Every file", "Все досье"),
  everyFileDocumentRequestMessage: b("Every file, document, request, message and notice goes back to its starting point, and files opened since are removed.", "Каждое досье, документ, запрос, сообщение и уведомление возвращаются в исходное состояние, а досье, открытые с тех пор, удаляются."),
  everyFileWasCleared: b("Every file was cleared.", "Все досье удалены."),
  everyShipmentFileGoesWith: b("Every shipment file goes, with its documents, requests, messages and notices. Companies, their people and their papers stay. The ledger keeps each file's history.", "Удаляются все досье поставок с документами, запросами, сообщениями и уведомлениями. Компании, их сотрудники и документы остаются. Реестр хранит историю каждого досье."),
  oneFile: b("One file", "Одно досье"),
  putsFilesBackToWhere: b("Puts files back to where they started.", "Возвращает досье в исходное состояние."),
  reason: b("Reason", "Причина"),
  startAgain: b("Start again", "Начать заново"),
  startEveryFileAgain: b("Start every file again?", "Вернуть все досье в исходное состояние?"),
  startEveryFileAgain2: b("Start every file again", "Вернуть все досье в исходное состояние"),
  startOver: b("Start over", "Начать сначала"),
  startOver2: b("Start over", "Начать сначала"),
  startThisFileAgain: b("Start this file again?", "Вернуть это досье в исходное состояние?"),
  theFileItsDocumentsRequests: b("The file, its documents, requests, messages and history go back to where they started.", "Досье, его документы, запросы, сообщения и история возвращаются в исходное состояние."),
  thisAffectsEveryoneUsingSila: b("This affects everyone using Sila.", "Это затрагивает всех, кто пользуется Sila."),
  thisAffectsEveryoneUsingThis: b("This affects everyone using this sandbox and can't be undone.", "Это затрагивает всех, кто пользуется этой песочницей, и не может быть отменено."),
} as const;
