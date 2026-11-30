import type { PitchSizeId } from './tacticsData';
import type { TacticalRoleId } from './tacticsRoles';

export interface RoleBlueprintEn {
  titleEn: string;
  startingPosition: string;
  offBallMovement: string;
  inPossession: string[];
  outOfPossession: string[];
  defensiveTransition: string;
  attackingTransition: string;
  commonMistakes: string[];
  coachingCorrection: string;
  positionalRelationships: string;
  goldenRule: string;
  byFormat: Partial<Record<PitchSizeId, {
    startingNote: string;
    extraInPossession?: string;
    extraOutOfPossession?: string;
    goldenOverride?: string;
  }>>;
}

export const SLOT_LABEL_EN: Record<string, string> = {
  'حارس المرمى': 'Goalkeeper',
  'حارس مرمى': 'Goalkeeper',
  'حارس': 'Goalkeeper',
  'مدافع أيمن': 'Right Defender',
  'مدافع أيسر': 'Left Defender',
  'وسط أيمن': 'Right Midfielder',
  'وسط أيسر': 'Left Midfielder',
  'مهاجم ثابت': 'Target Striker',
  'مدافع ليبرو': 'Sweeper / Libero',
  'مهاجم أيمن': 'Right Forward',
  'مهاجم أيسر': 'Left Forward',
  'صانع ألعاب #10': 'Playmaker #10',
  'صانع ألعاب': 'Playmaker',
  'جناح/مهاجم أيمن': 'Right Wing / Forward',
  'ظهير أيمن': 'Right Back',
  'ظهير أيسر': 'Left Back',
  'قلب دفاع': 'Center Back',
  'قلب دفاع أيمن': 'Right Center Back',
  'قلب دفاع أيسر': 'Left Center Back',
  'محور الربط': 'Holding Pivot',
  'قلب الدفاع': 'Center Back',
  'طرف أيمن': 'Right Wide Midfielder',
  'طرف أيسر': 'Left Wide Midfielder',
  'مايسترو الوسط': 'Midfield Maestro',
  'رأس الحربة': 'Center Forward',
  'رأس حربة': 'Center Forward',
  'مدافع': 'Defender',
  'مهاجم': 'Striker',
  'جناح أيمن': 'Right Winger',
  'جناح أيسر': 'Left Winger',
  'مهاجم صريح': 'Center Forward',
  'ارتكاز': 'Holding Midfielder',
  'محور أيمن': 'Right Pivot',
  'محور أيسر': 'Left Pivot',
  'ظهير جناح أيمن': 'Right Wing-Back',
  'ظهير جناح أيسر': 'Left Wing-Back',
};

export function translateSlotLabel(labelAr: string, lang: 'ar' | 'en' = 'ar'): string {
  if (lang !== 'en') return labelAr;
  return SLOT_LABEL_EN[labelAr] || labelAr;
}

export const ROLE_BLUEPRINTS_EN: Record<TacticalRoleId, RoleBlueprintEn> = {
  GK: {
    titleEn: 'Goalkeeper (Plus-One)',
    startingPosition: 'Goal center stepped two paces off the six-yard line to read depth and narrow angles.',
    offBallMovement: 'Shift laterally with the ball line to always stay an open passing option outside the striker’s cover shadow.',
    inPossession: [
      'Start build-up with a crisp ground pass to the free defender or break the first line into the dropping pivot.',
      'Act as the "+1" spare player with your feet against a high press.',
      'Switch sides quickly whenever the opponent traps the near touchline.',
    ],
    outOfPossession: [
      'Close the shooting angle early on breakaways without diving prematurely.',
      'Command the back line clearly on free runners and blind-side runs.',
      'Sweep balls played behind a high defensive line (Sweeper-Keeper).',
    ],
    defensiveTransition: 'Recover your balanced set position immediately to prevent chipped shots while alerting the nearest defender to delay the counter.',
    attackingTransition: 'Launch an instant counter within two seconds using an accurate throw or sharp ground pass.',
    commonMistakes: [
      'Staying glued to the goal line and leaving massive space behind the defense.',
      'Passing into a surrounded defender facing backward.',
      'Remaining silent during crosses, rotations, and set-piece marking.',
    ],
    coachingCorrection: 'Scan the pitch half a second before collecting the ball: release immediately if a runner is free, otherwise settle the tempo and build calmly.',
    positionalRelationships: 'Forms the core build-up triangle with the center-backs (or full-backs in 6v6/7v7) and #6 pivot for clean progression.',
    goldenRule: 'You are the only player seeing the entire pitch — your clear voice and first decision prevent half of all goals.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (no offside): stepping to the edge of the box gives a 6v5 build-up overload and a quick throw creates an instant breakaway.',
        goldenOverride: 'In 6v6 (no offside): your fast throw behind their line creates a scoring chance in 3 seconds!',
      },
      '7v7': {
        startingNote: 'In 7v7: act as the base of a build-up triangle with both defenders to open angles into the pivot or far winger.',
      },
      '11v11': {
        startingNote: 'In 11v11: monitor your defensive line height and offside trap, sweeping long balls behind the center-backs.',
        extraOutOfPossession: 'Organize the wall and marking assignments on corners and free kicks.',
      },
    },
  },
  CB: {
    titleEn: 'Central Defender (CB)',
    startingPosition: 'Defensive axis between goal and center circle with an angled body stance ready to sprint backward.',
    offBallMovement: 'Slide laterally with the ball to protect depth and keep a clean passing lane open for the keeper.',
    inPossession: [
      'Break the first press line with a firm ground pass into the pivot or playmaker between the lines.',
      'Carry the ball into open space when opponents drop off to force a midfielder to step out.',
      'Hit the diagonal switch to the free wing when the middle is congested.',
    ],
    outOfPossession: [
      'Protect the central corridor and deny direct passes into the striker’s feet.',
      'Hold proper jockey distance without lunging and losing balance.',
      'Lead the timing of stepping up or dropping off as a defensive unit.',
    ],
    defensiveTransition: 'Delay the ball carrier and steer them wide while blocking central shots until recovery arrives.',
    attackingTransition: 'Play the first safe forward pass into the playmaker or breaking winger as soon as you win possession.',
    commonMistakes: [
      'Diving in recklessly to win the ball and exposing the space behind you.',
      'Clearing aimlessly when an easy ground pass is available.',
      'Defending square-on, making it slow to turn on through balls.',
    ],
    coachingCorrection: 'Hold a 45-degree side-on stance (one foot forward); you see both ball and striker and can turn in half a stride.',
    positionalRelationships: 'Safety valve behind #6 and advancing flanks — whenever a teammate steps up, immediately cover central depth.',
    goldenRule: 'The last defender never gambles — delay the striker and buy two seconds for your team instead of diving in.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (no offside): always check the goal-hanging striker behind you before stepping out to press.',
      },
      '7v7': {
        startingNote: 'In 7v7 (especially 3-2-1): you anchor the back three and cover behind both full-backs when they push up.',
      },
      '11v11': {
        startingNote: 'In 11v11 (especially 3-5-2): control the offside line height and protect the gaps between RCB and LCB.',
      },
    },
  },
  RCB: {
    titleEn: 'Right Center Back (RCB)',
    startingPosition: 'Right defensive half-space between the six-yard lane and the right-back, 10–14m from your partner.',
    offBallMovement: 'Widen to the right in build-up to create clean passing angles with the goalkeeper and right-back.',
    inPossession: [
      'Thread diagonal line-breaking passes to the right midfielder or right winger.',
      'Circulate quickly across to LCB to switch the point of attack.',
      'Step into midfield with the ball if unpressed to attract the opponent’s winger.',
    ],
    outOfPossession: [
      'Cover space behind the right-back when they overlap or get beaten.',
      'Track diagonal runs by the striker or opposite winger into the box.',
      'Hold the offside line in strict sync with LCB.',
    ],
    defensiveTransition: 'Protect the right half-space and block through balls down the channel behind RB.',
    attackingTransition: 'Feed RB or the freed pivot immediately to beat the opponent’s counter-press.',
    commonMistakes: [
      'Getting pulled too wide and opening a fatal central gap between you and LCB.',
      'Dropping a yard deeper than the line and playing opponents onside in 11v11.',
    ],
    coachingCorrection: 'Keep a steady gap with LCB and shift as one block — if you step wide, the pivot or LCB tucks in behind you.',
    positionalRelationships: 'Directly linked with LCB (line balance), RB (flank cover), and DM6 (inner lane protection).',
    goldenRule: 'Never let the gap between center-backs split open — step wide only once the center is covered.',
    byFormat: {
      '11v11': {
        startingNote: 'In 11v11: hold the offside line in sync with LCB and guard the channel between you and RB.',
      },
    },
  },
  LCB: {
    titleEn: 'Left Center Back (LCB)',
    startingPosition: 'Left defensive half-space maintaining balanced spacing beside RCB.',
    offBallMovement: 'Split left to give the goalkeeper an outlet and open passing lanes to the pivot or left-back.',
    inPossession: [
      'Open passing angles (left foot or open hips inward) toward the left CM and left winger.',
      'Switch swiftly to RCB to escape a press trapped on the left.',
      'Punch ground passes between lines whenever the opposing winger steps up to press.',
    ],
    outOfPossession: [
      'Guard the left half-space and cover behind your advancing left-back.',
      'Mark tightly inside the box against crosses from the right flank.',
      'Keep a unified defensive line without breaking offside alignment.',
    ],
    defensiveTransition: 'Drop diagonally to shield the center and far post as soon as possession turns over on the right.',
    attackingTransition: 'Snap a clean vertical pass into midfield or the left winger upon winning the ball.',
    commonMistakes: [
      'Playing slow square passes across the box under pressure.',
      'Leaving a large gap to RCB whenever the left-back bombs forward.',
    ],
    coachingCorrection: 'Open your body upfield before receiving so you spot both the left-back and pivot in one glance.',
    positionalRelationships: 'Forms a tight central pair with RCB and a build-up triangle with LB and DM6.',
    goldenRule: 'Open your body before the ball arrives — one clean first touch beats two pressers.',
    byFormat: {
      '11v11': {
        startingNote: 'In 11v11: stay synchronized with RCB for the offside line and cover behind LB.',
      },
    },
  },
  RB: {
    titleEn: 'Right Back / Right Defender (RB)',
    startingPosition: 'Right defensive corridor maintaining a diagonal relationship with the center-back or left defender.',
    offBallMovement: 'Stretch wide in build-up, then time overlaps or underlaps based on the winger’s movement.',
    inPossession: [
      'Offer a safe wide outlet for the goalkeeper or center-back under pressure.',
      'Support the right winger to build 2v1 overloads down the flank.',
      'Deliver low driven crosses or cutbacks once reaching the final third.',
    ],
    outOfPossession: [
      'Show the opposing left winger toward the touchline and deny cuts inside.',
      'Tuck centrally to guard the far post when the ball is on the left flank.',
      'Avoid diving into 1v1s without cover behind you.',
    ],
    defensiveTransition: 'Sprint diagonally back toward the box immediately if possession is lost while high up.',
    attackingTransition: 'Provide instant width to stretch their back line or sprint into the vacant flank.',
    commonMistakes: [
      'Advancing at the exact same time as LB in 6v6/7v7 and leaving the back completely exposed.',
      'Forgetting far-post coverage when the opponent attacks down the opposite side.',
    ],
    coachingCorrection: 'Seesaw rule: only push forward once you verify the opposite defender or pivot is holding depth.',
    positionalRelationships: 'Partners with RW/RM on the right flank and maintains rotational cover with LB/RCB.',
    goldenRule: 'When the ball is on the left, tuck in to protect the far post — never ball-watch out on the touchline.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (2-2-1 / 2-1-2): you are half the back line — pushing forward requires LB to tuck in centrally.',
      },
      '7v7': {
        startingNote: 'In 7v7 (2-3-1 / 3-2-1): provide width in build-up and overlap whenever the winger cuts into the half-space.',
      },
      '11v11': {
        startingNote: 'In 11v11: alternate between wide overlaps and inverting into midfield to support the pivot.',
      },
    },
  },
  LB: {
    titleEn: 'Left Back / Left Defender (LB)',
    startingPosition: 'Left defensive flank balanced diagonally with the right defender and midfield line.',
    offBallMovement: 'Hold touchline width in build-up and time your forward burst when the left winger cuts inside.',
    inPossession: [
      'Receive from GK or LCB with an open stance giving you two exits (line or inside).',
      'Form a passing triangle with the left CM and winger to bypass pressure.',
      'Hold rest-defense balance whenever the right-back pushes high.',
    ],
    outOfPossession: [
      'Shut down the opposing right winger’s inside lane and force them onto the line.',
      'Narrow inside to cover the far post when attacks come down the right.',
      'Keep compact spacing next to your defensive partner.',
    ],
    defensiveTransition: 'Seal the diagonal central lane first, then the touchline to stop direct balls toward goal.',
    attackingTransition: 'Push rapidly down the left line to offer a wide outlet that stretches a compact block.',
    commonMistakes: [
      'Chasing a striker who drops into midfield and leaving their winger free on the touchline.',
      'Playing blind passes up the line into a teammate tightly marked from behind.',
    ],
    coachingCorrection: 'Check your teammate’s back shoulder before passing up the line; if pressed, play inside or recycle to switch.',
    positionalRelationships: 'Balances inversely with RB (one goes, one stays) and connects in a triangle with LW/LM and LCB.',
    goldenRule: 'Your balance is our safety net: when the right defender joins the attack, you become the second central guard.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6: tuck into the center immediately as soon as the right defender pushes into midfield.',
      },
      '7v7': {
        startingNote: 'In 7v7: combine with RB and the pivot to form a secure possession and counter-prevention base.',
      },
      '11v11': {
        startingNote: 'In 11v11: coordinate with LW to attack behind their full-back or tuck into a back three in build-up.',
      },
    },
  },
  RWB: {
    titleEn: 'Right Wing-Back (RWB)',
    startingPosition: 'Entire right flank (between defense and midfield) providing full attacking width in 3-5-2.',
    offBallMovement: 'Stretch high to pin their full-back, then burst behind on quick switches of play.',
    inPossession: [
      'Hold maximum touchline width to open half-spaces for your #8s and strikers.',
      'Whip low driven balls or curved crosses toward the far post.',
      'Circulate and switch rapidly side-to-side with LWB.',
    ],
    outOfPossession: [
      'Recover fast to turn 3-5-2 into a compact back five (5-3-2).',
      'Press their left-back early to stop crosses at source.',
    ],
    defensiveTransition: 'Immediate recovery sprint to shut the right flank and spare RCB from 2v1 exposure.',
    attackingTransition: 'Sprint down the vacant right corridor as an immediate diagonal counter outlet.',
    commonMistakes: [
      'Jogging back in transition and leaving RCB isolated 1v2.',
      'Drifting centrally too often and crowding your strikers.',
    ],
    coachingCorrection: 'Stay glued to the touchline when the ball is on the left — switching to you breaks any compact block.',
    positionalRelationships: 'Linked with RCB behind (flank cover) and RCM8 in the half-space (rotations).',
    goldenRule: 'You are the right lung of 3-5-2: provide width in attack and complete the back five in defense.',
    byFormat: {
      '11v11': {
        startingNote: 'In 11v11 (3-5-2): owning the entire right flank is what makes this shape superior in both phases.',
      },
    },
  },
  LWB: {
    titleEn: 'Left Wing-Back (LWB)',
    startingPosition: 'Entire left corridor level with the midfield line.',
    offBallMovement: 'Time late back-post surges whenever the ball reaches the right flank.',
    inPossession: [
      'Hold left width to force the opponent’s defense to stretch and open the middle.',
      'Combine with LCM8 and burst to the byline for cutbacks.',
    ],
    outOfPossession: [
      'Drop rapidly to complete the five-man defensive line outside LCB.',
      'Prevent the opposing right-back from building out freely.',
    ],
    defensiveTransition: 'Sprint back into the back line so LCB is never left 1v2 against winger and full-back.',
    attackingTransition: 'Drive into the open left channel as a quick diagonal outlet.',
    commonMistakes: [
      'Leaving the flank unguarded after high turnovers.',
      'Sending hopeful crosses without checking striker positions.',
    ],
    coachingCorrection: 'Lift your head before crossing: pick out the late runner at the penalty spot or back post.',
    positionalRelationships: 'Syncs with LCB behind, LCM8 in the half-space, and RWB for side-to-side balance.',
    goldenRule: 'When RWB pushes high, hold balance; when the ball goes right, attack the far post.',
    byFormat: {
      '11v11': {
        startingNote: 'In 11v11 (3-5-2): delivers full left width and completes the 5-man block without the ball.',
      },
    },
  },
  DM6: {
    titleEn: 'Holding Pivot (#6)',
    startingPosition: 'Directly in front of the center-backs at the heart of the pitch, linking defense to attack.',
    offBallMovement: 'Constantly shift 3–5 meters outside the opposing striker’s cover shadow to receive facing forward.',
    inPossession: [
      'Scan over your shoulder before receiving from defense and play crisply in two touches.',
      'Switch play smoothly from a congested flank to the free side.',
      'Hold position behind the ball as a safe recycle option when the final third is locked.',
    ],
    outOfPossession: [
      'Screen the vertical passing lane into the opponent’s #10.',
      'Plug gaps whenever a full-back or #8 pushes forward.',
      'Win second balls just outside the penalty box.',
    ],
    defensiveTransition: 'First shield against counters: lock the center, slow their transition, and funnel them wide.',
    attackingTransition: 'Play the smart first vertical pass to the playmaker or breaking forward as soon as you intercept.',
    commonMistakes: [
      'Hiding behind the opposing striker during build-up instead of showing at an angle.',
      'Chasing the ball out wide and leaving the center in front of the box empty.',
      'Dwellling on the ball under pressure in a dangerous zone.',
    ],
    coachingCorrection: 'Check both shoulders twice before the ball arrives; if a presser is on your back, lay it off one-touch to a forward-facing teammate (third man).',
    positionalRelationships: 'Balance anchor between the back line (CB/RB/LB) and creators (CM8/CAM10) — protects behind runners and feeds attack.',
    goldenRule: 'You are the team’s compass: never chase the ball blindly — lock the center, scan, and dictate tempo.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (1-3-1 or 2-1-2): you are the single bridge between back and front — losing it here means a breakaway.',
      },
      '7v7': {
        startingNote: 'In 7v7 (2-3-1 / 3-2-1): orchestrate build-up with the backs and cover behind advancing wingers.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-3-3 lone pivot or 4-2-3-1 double pivot): anchor rest-defense and cut out balls between the lines.',
      },
    },
  },
  CM: {
    titleEn: 'Central Midfielder (CM)',
    startingPosition: 'Heart of midfield spaced evenly between defense and attack to keep connections alive.',
    offBallMovement: 'Move continuously to form angled passing triangles around the ball carrier.',
    inPossession: [
      'Link back to front with crisp one- or two-touch passing.',
      'Slip into the half-space to receive third-man layoffs.',
      'Switch the point of attack when one flank gets overloaded.',
    ],
    outOfPossession: [
      'Stay compact with the back line and seal inside lanes.',
      'Counter-press immediately on turnovers in the middle third.',
    ],
    defensiveTransition: 'Shut the vertical lane right away and track any opposing runner bursting from deep.',
    attackingTransition: 'Support under the counter-attack in staggered depth to offer a shot or cutback lane.',
    commonMistakes: [
      'Standing flat on the same horizontal line as your midfield partner instead of staggering diagonally.',
      'Chasing the ball everywhere and vacating the center of midfield.',
    ],
    coachingCorrection: 'Always stay on a different height from your midfield partner so one defender cannot screen you both.',
    positionalRelationships: 'Forms connecting triangles with the nearest defender and wide/forward teammates.',
    goldenRule: 'Scan before receiving — your first-second decision can bypass two opponent lines.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6: you are the rhythm engine linking defense to striker, covering flank and center in turns.',
      },
      '7v7': {
        startingNote: 'In 7v7: form the central control triangle alongside the pivot and winger.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-4-2): alternate clearly with your partner — one supports attack while the other protects.',
      },
    },
  },
  CM8: {
    titleEn: 'Box-to-Box Midfielder (#8)',
    startingPosition: 'Central half-space between the pivot and striker, poised to break between lines or recover defensively.',
    offBallMovement: 'Time late box arrivals and rotate smoothly with the winger and full-back.',
    inPossession: [
      'Receive in the half-space on a half-turn and face goal immediately.',
      'Break pressing lines with wall passes (one-twos) and surge into space.',
      'Threaten goal with shots from the edge or through balls when they drop.',
    ],
    outOfPossession: [
      'Press the opposing pivot and cut off central passing lanes.',
      'Track back fast to prevent flank 2v1s against your full-back.',
    ],
    defensiveTransition: 'Counter-press aggressively for 5 seconds when near, or snap into the half-space.',
    attackingTransition: 'Surge vertically alongside the striker to offer an edge-of-box or central option.',
    commonMistakes: [
      'Pushing up alongside every other midfielder and leaving the #6 exposed to a 3v1 counter.',
      'Receiving closed-off with your back to the entire pitch under pressure.',
    ],
    coachingCorrection: 'Receive with your back foot so one touch opens the whole field in front of you.',
    positionalRelationships: 'Connects DM6 behind, the striker ahead, and the winger/full-back in your channel to build the side triangle.',
    goldenRule: 'Read your midfield partner: if they surge into the box, hold balance at the edge.',
    byFormat: {
      '7v7': {
        startingNote: 'In 7v7: smart movement between the lines breaks congested midfields and adds numbers up top.',
      },
      '11v11': {
        startingNote: 'In 11v11: attacking the half-spaces and covering behind an overlapping full-back define your role.',
      },
    },
  },
  RCM8: {
    titleEn: 'Right Central Midfielder (#8 Right)',
    startingPosition: 'Right half-space connecting #6, the right winger, and the right-back.',
    offBallMovement: 'Dart through the channel between CB and LB (underlap) whenever RW pins the touchline.',
    inPossession: [
      'Build the right-side triangle with RB and RW to unlock compact defenses.',
      'Hit quick diagonals into the striker or far winger (LW).',
      'Make late box runs to finish crosses coming from the left.',
    ],
    outOfPossession: [
      'Shield the right half-space and press the opposing left center-back.',
      'Slide over to cover the right flank whenever RB overlaps.',
    ],
    defensiveTransition: 'Counter-press the ball carrier or drop diagonally to shut the right counter lane.',
    attackingTransition: 'Drive directly through the right half-space to support ST and RW.',
    commonMistakes: [
      'Drifting onto the touchline and crowding RW in the same lane.',
      'Forgetting to cover behind RB when they push high.',
    ],
    coachingCorrection: 'If the winger stays wide, attack the half-space; if the winger tucks inside, hold the touchline width.',
    positionalRelationships: 'Forms the golden right triangle with RB and RW while balancing vertically with LCM8 and DM6.',
    goldenRule: 'Never stand in the same vertical lane as your winger — occupy the half-space to open angles.',
    byFormat: {
      '11v11': {
        startingNote: 'In 11v11 (4-3-3 & 3-5-2): master of the right half-space, unlocking blocks via rotations with RW/RWB.',
      },
    },
  },
  LCM8: {
    titleEn: 'Left Central Midfielder (#8 Left)',
    startingPosition: 'Left half-space connecting #6, the left winger, and the left-back.',
    offBallMovement: 'Burst into the gap between full-back and center-back once LW draws markers wide.',
    inPossession: [
      'Create the left triangle with LB and LW and thread through balls behind.',
      'Hold central balance whenever RCM8 crashes the penalty area.',
      'Switch play crisply toward the open right flank.',
    ],
    outOfPossession: [
      'Lock the left half-space and assist LB against right-side overloads.',
      'Block diagonal passes aimed into the penalty area.',
    ],
    defensiveTransition: 'Seal the left inner lane immediately or join the counter-pressing trap.',
    attackingTransition: 'Release LW or ST quickly, then sprint in support around the D.',
    commonMistakes: [
      'Abandoning the left half-space and opening a corridor between DM6 and LB.',
      'Arriving late to support cutbacks on the edge of the box.',
    ],
    coachingCorrection: 'Read RCM8’s timing; staggered vertical height gives you both attacking punch and defensive cover.',
    positionalRelationships: 'Forms the left triangle with LB and LW while balancing RCM8 and DM6.',
    goldenRule: 'Your triangle with full-back and winger is the key to unlocking any left-side block.',
    byFormat: {
      '11v11': {
        startingNote: 'In 11v11 (4-3-3 & 3-5-2): balancing with RCM8 gives your team total half-space control.',
      },
    },
  },
  RM: {
    titleEn: 'Right Midfielder / Wide Right (RM)',
    startingPosition: 'Right flank ready to hug the touchline or cut sharply into the half-space.',
    offBallMovement: 'Hold wide to drag the defender, then dart diagonally in behind when play goes central or far-side.',
    inPossession: [
      'Stretch the pitch to relieve pressure and give the playmaker a quick wide exit.',
      'Beat markers 1v1 positively or deliver low cutbacks into the box.',
      'Tuck inside to link midfield whenever RB overlaps outside.',
    ],
    outOfPossession: [
      'Press the opposing left-back to stop build-up down their left.',
      'Track back to double-team and spare your defender from 2v1s.',
    ],
    defensiveTransition: 'Recover diagonally at full pace to narrow the pitch and help midfield.',
    attackingTransition: 'Explode into the right touchline corridor to stretch them on deadly counters.',
    commonMistakes: [
      'Standing static on the touchline without changing pace or cutting inside.',
      'Leaving the full-back isolated in defense after a turnover.',
    ],
    coachingCorrection: 'When the ball is on the left, become a second striker attacking the back post; when on the right, isolate 1v1.',
    positionalRelationships: 'Partners with RB/RCB down the right and completes the attacking triangle with ST and #10.',
    goldenRule: 'Don’t stay glued to the chalk — alternating width and half-space runs unbalances any defender.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6: dual role — stretch wide in attack and shut down the flank beside your defender within 3 seconds.',
      },
      '7v7': {
        startingNote: 'In 7v7 (2-3-1): tuck inside when the full-back overlaps and attack the far post on left crosses.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-4-2): keep the flat four compact defensively and burst behind their full-back going forward.',
      },
    },
  },
  LM: {
    titleEn: 'Left Midfielder / Wide Left (LM)',
    startingPosition: 'Left corridor and left half-space balancing build-up support with penetration.',
    offBallMovement: 'Drop to help build out under pressure, then burst diagonally behind their right-back.',
    inPossession: [
      'Connect defense and attack through left-side passing triangles.',
      'Switch sides or slide a through ball to the striker when space opens.',
      'Attack the back post on attacks developing down the right.',
    ],
    outOfPossession: [
      'Lock the left flank and squeeze inward beside your nearest central midfielder.',
      'Track runs by the opposing right-back.',
    ],
    defensiveTransition: 'Snap back to the midfield line and block diagonal passes into the heart of the pitch.',
    attackingTransition: 'Sprint down the left or slip an early pass to the striker before their defense resets.',
    commonMistakes: [
      'Being slow to track back during rapid switches of play.',
      'Holding the ball too long and missing the striker’s run window.',
    ],
    coachingCorrection: 'Decide before the ball arrives whether to thread inside or drive down the line — the first touch sets it up.',
    positionalRelationships: 'Forms the left triangle alongside LB and the striker/playmaker.',
    goldenRule: 'Balancing build-up support with back-post surges makes the difference.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6: drop to help build out from the back, then burst centrally or wide once pressure breaks.',
      },
      '7v7': {
        startingNote: 'In 7v7: your diagonal tuck inward opens the touchline for the left defender to overlap.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-4-2): guard the midfield four defensively while creating crosses and runs in behind.',
      },
    },
  },
  CAM10: {
    titleEn: 'Playmaker (#10 — Between the Lines)',
    startingPosition: 'Empty pocket between the opponent’s midfield and back line, right behind your striker.',
    offBallMovement: 'Ghost into the opposing pivot’s blind side, adjusting depth dynamically to the press.',
    inPossession: [
      'Receive on the half-turn between lines and face goal immediately.',
      'Thread decisive through balls for the striker or breaking wingers.',
      'Draw a center-back out of line to free space behind or strike from the edge.',
    ],
    outOfPossession: [
      'Screen passes into the opponent’s #6 using your cover shadow while pressing.',
      'Help the striker steer opposing build-up toward one touchline.',
    ],
    defensiveTransition: 'Lead the immediate counter-press so opponents cannot play cleanly through the middle.',
    attackingTransition: 'Counter-attack engine: receive centrally and release a winger or striker within 3 seconds.',
    commonMistakes: [
      'Dropping all the way to the back line and leaving the attacking pocket empty.',
      'Standing directly in the pivot’s sightline where passes are easily intercepted.',
      'Over-dribbling instead of releasing runners at the golden moment.',
    ],
    coachingCorrection: 'Scan behind before the ball arrives; if tightly marked, lay off one-touch for the third man — if given a yard, turn and drive.',
    positionalRelationships: 'Heart of the attacking web: fed by DM6/CB, feeds ST and RW/LW, and exploits space pinned by ST.',
    goldenRule: '#10 is not a static spot — it is 3 roles in 1: Playmaker, Pocket Hunter, and Pressing #10.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (2-1-2): you are the sole link between backs and forwards — pocket movement opens every option.',
      },
      '7v7': {
        startingNote: 'In 7v7 (2-3-1): anchor the attacking trio centrally, connecting both wingers to the striker.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-2-3-1): thrive between their holding mids and center-backs with the double pivot shielding you.',
      },
    },
  },
  RW: {
    titleEn: 'Right Winger (RW)',
    startingPosition: 'High and wide on the right touchline to stretch their defense and isolate the left-back.',
    offBallMovement: 'Hold wide to open the half-space, then dart diagonally toward the back post or behind the LB on switches.',
    inPossession: [
      'Attack the full-back 1v1 to hit the byline or cut inside toward goal.',
      'Play sharp low cutbacks toward the penalty spot.',
      'Rotate with RB or RCM8 to scramble their marking.',
    ],
    outOfPossession: [
      'Press the opposing CB/LB on an arc that shuts down central passing lanes.',
      'Drop to seal the right half-space when opponents hold possession.',
    ],
    defensiveTransition: 'Press immediately if lost on the right, or narrow centrally fast to block the counter.',
    attackingTransition: 'Sprint into vacant space behind their pushed-up left-back.',
    commonMistakes: [
      'Drifting inside too early before the ball arrives and shrinking space for the striker.',
      'Forcing tight-angle shots while ignoring open teammates centrally.',
    ],
    coachingCorrection: 'Hold width until the ball travels toward your side, then attack space sharply — either outside or inside.',
    positionalRelationships: 'Operates in the attacking triangle with RB and RCM8/CAM10, balancing opposite LW (one holds width, one crashes the box).',
    goldenRule: 'Stretch wide to open the center for teammates — and attack the far post whenever play shifts left.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (no offside): quick sprints on the right open direct diagonal passes from keeper or midfield.',
      },
      '7v7': {
        startingNote: 'In 7v7: interchanging with your central midfielder creates 2v1 overloads on the right flank.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-3-3 / 4-2-3-1): time runs on the offside line behind LB and combine with RCM8 and RB.',
      },
    },
  },
  LW: {
    titleEn: 'Left Winger (LW)',
    startingPosition: 'High and wide on the left touchline to stretch the block and isolate the right-back 1v1.',
    offBallMovement: 'Pull the full-back wide, then curve an out-to-in run behind them toward goal.',
    inPossession: [
      'Receive crisp switches and isolate their full-back 1v1.',
      'Cut inside to combine with the playmaker or bend shots toward the far post.',
      'Slide low cutbacks for the striker and late midfield runners.',
    ],
    outOfPossession: [
      'Steer opposing build-up away from their right flank and block inside passes.',
      'Recover to help LB whenever their full-back and winger overlap together.',
    ],
    defensiveTransition: 'Block the first forward transition lane or sprint diagonally back to protect the left flank.',
    attackingTransition: 'Explode into the gap behind their advanced right-back as soon as possession turns over.',
    commonMistakes: [
      'Straying offside in 11v11 by starting the run before the passer lifts their head.',
      'Ignoring tracking duties and leaving LB 1v2.',
    ],
    coachingCorrection: 'Start your run along the line before curving inward to stay onside and beat the full-back’s blind side.',
    positionalRelationships: 'Forms the left triangle with LB and LCM8/CAM10 while complementing ST and RW inside the box.',
    goldenRule: 'Time your sprint as your teammate lifts their head — one smart step puts you through on goal.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (no offside): use the freedom to pin their defender wide and open the center for your playmaker.',
      },
      '7v7': {
        startingNote: 'In 7v7: alternate with the left midfielder between touchline width and diagonal inside runs.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-3-3 / 4-2-3-1): you are a true winger, not a striker — stay onside and attack the left channel and back post.',
      },
    },
  },
  ST: {
    titleEn: 'Target Striker (ST)',
    startingPosition: 'Tip of the attack between the center-backs, pinning their back line to open space behind.',
    offBallMovement: 'Vary between pinning center-backs, dropping short to link play, and spinning into the channels.',
    inPossession: [
      'Act as a wall-pass target, laying off one-touch to runners facing goal.',
      'Dart sharply to the near post or penalty spot for one-touch finishes.',
      'Drag a defender wide to open a central lane for the #10 or winger.',
    ],
    outOfPossession: [
      'Trigger the first press with a curved run sealing central passes and forcing play to one side.',
      'Block easy passes from center-back into their #6 pivot.',
    ],
    defensiveTransition: 'Cut off the first central outlet immediately to buy two seconds for your team to set.',
    attackingTransition: 'Sprint directly into the widest channel behind their line or show with your back to drag defenders.',
    commonMistakes: [
      'Standing still between center-backs waiting for the ball to feet.',
      'Running straight without a double movement (check-in / check-out).',
      'Taking an extra unnecessary touch inside the box before shooting.',
    ],
    coachingCorrection: 'Make a sharp two-step check-in fake before spinning deep (or vice versa) to gain a full yard of separation.',
    positionalRelationships: 'Creates space for #10 and wingers by pinning CBs, while feeding off crosses from RW/LW and passes from CAM10.',
    goldenRule: 'Your movement before the pass is half the goal — separate from your marker before the ball arrives.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (no offside): hanging on the last defender’s shoulder forces them deep and opens midfield for your team.',
        goldenOverride: 'In 6v6 (no offside): pin the last defender’s blind side — either break clear 1v1 or free midfield for your playmaker!',
      },
      '7v7': {
        startingNote: 'In 7v7: shift between defenders to pull one out and open the channel for the winger or late #8.',
      },
      '11v11': {
        startingNote: 'In 11v11: ride the offside line precisely on the last defender and mix link drops with runs behind high lines.',
      },
    },
  },
  ST9: {
    titleEn: 'Center Forward (#9)',
    startingPosition: 'Between the center-backs on the last defender’s shoulder, ready to link play or sprint deep.',
    offBallMovement: 'Constant separation cues (double movement): fake dropping short then sprint the channel, or pull CBs to free the near post.',
    inPossession: [
      'Pin both center-backs to stretch the gap between defense and midfield for #10 and #8.',
      'Set the ball one-touch for late runners and spin immediately toward goal.',
      'Finish decisively with one touch inside the penalty area.',
    ],
    outOfPossession: [
      'Lead the first press on an arc denying passes to the second CB or pivot.',
      'Set the team’s trigger for swarming the opponent’s back build-up.',
    ],
    defensiveTransition: 'Delay the ball-playing center-back and stop quick switches of play.',
    attackingTransition: 'Burst into the gap between CB and pushed-up full-back calling for the vertical pass.',
    commonMistakes: [
      'Getting caught offside repeatedly in 11v11 by failing to glance across the back line.',
      'Dropping too deep into midfield and leaving the box empty.',
    ],
    coachingCorrection: 'Glance sideways at the last defender before curving runs in 11v11; in 6v6/7v7 use no-offside depth to stretch the pitch.',
    positionalRelationships: 'Forward focal point around which CAM10, RW/LW, and CM8 build every attack.',
    goldenRule: 'A great #9 creates space for teammates just as often as they score themselves.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (no offside): pin their defenders deep and show in their blind spot behind them.',
      },
      '7v7': {
        startingNote: 'In 7v7: play as a smart focal point, opening penetration lanes for the three midfielders behind you.',
      },
      '11v11': {
        startingNote: 'In 11v11 (4-3-3 & 4-2-3-1): respect offside, attack the gap between CBs, and open channels for wingers.',
      },
    },
  },
  RS: {
    titleEn: 'Right Striker (Front Two)',
    startingPosition: 'Right attacking channel between their center-back and left-back, staggered vertically with LS.',
    offBallMovement: 'Mirror your strike partner: when they drop to link, sprint deep right away; when they run deep, drop to receive.',
    inPossession: [
      'Split the back line with opposing runs alongside LS (split runs).',
      'Combine with fast give-and-gos in and around the box.',
      'Attack the near post on crosses delivered from the left.',
    ],
    outOfPossession: [
      'Screen their right pivot and stop center-backs stepping out with the ball.',
      'Coordinate with LS to shut central vertical passes.',
    ],
    defensiveTransition: 'Block the lane into their holding mid to force predictable square passes.',
    attackingTransition: 'Angle diagonally into the right channel as an immediate through-ball outlet.',
    commonMistakes: [
      'Standing flat beside your strike partner so a single defender marks both of you.',
      'Both strikers dropping toward the ball at once, removing depth threat.',
    ],
    coachingCorrection: 'Stick to the rule: "One shows to feet while the other threatens in behind" on every attack.',
    positionalRelationships: 'Pairs seamlessly up top with LS/ST2 while connecting behind with RWB/RM and RCM8.',
    goldenRule: 'Always move opposite to your strike partner — opposing runs tear any back line apart.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (1-2-2 / 2-1-2): split wide right to separate defenders and open the center for your playmaker.',
      },
      '7v7': {
        startingNote: 'In 7v7 (2-2-2): form a relentless pressing and running pair with LS.',
      },
      '11v11': {
        startingNote: 'In 11v11 (3-5-2 / 4-4-2): attack the channel between LCB and LB and rotate continuously with your partner.',
      },
    },
  },
  LS: {
    titleEn: 'Left Striker (Front Two)',
    startingPosition: 'Left attacking channel spaced diagonally and vertically with the right striker.',
    offBallMovement: 'Exploit defenders tracking RS by bursting into the left channel or ghosting to the far post.',
    inPossession: [
      'Link cleanly in one touch with your strike partner and midfield runners.',
      'Crash the far post whenever crosses arrive from the right.',
      'Pin the right center-back to open space for LWB or LM.',
    ],
    outOfPossession: [
      'Force opposing build-up outside and stop diagonal passes into midfield.',
      'Press cooperatively with RS to seal the central lane.',
    ],
    defensiveTransition: 'Press the nearest defender immediately to stop rapid forward transitions.',
    attackingTransition: 'Sprint into the open space behind their opposing right-back.',
    commonMistakes: [
      'Making runs to the exact same spot inside the box as your partner.',
      'Ignoring cover on their pivot when shifting into defense.',
    ],
    coachingCorrection: 'If your partner attacks the near post, peel back toward the penalty spot or far post.',
    positionalRelationships: 'Balances dynamically with RS and connects with LWB/LM and LCM8.',
    goldenRule: 'Never run into the same pocket — leave the near post to your partner and hit the far post or top of the box.',
    byFormat: {
      '6v6': {
        startingNote: 'In 6v6 (1-2-2 / 2-1-2): drag their right defender wide and open direct shooting lanes.',
      },
      '7v7': {
        startingNote: 'In 7v7 (2-2-2): work in constant sync with RS to stretch their defense from both flanks.',
      },
      '11v11': {
        startingNote: 'In 11v11 (3-5-2 / 4-4-2): your balance with RS anchors front-line pressing and opens wide channels.',
      },
    },
  },
};
