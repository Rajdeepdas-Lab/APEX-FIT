import { getExerciseById, resolveClosestExercise } from './exerciseCatalog';
import { EXERCISE_GUIDES } from './exerciseGuide';
import { getGuideMuscleMapping, GUIDE_MUSCLE_MAP, GuideMuscleId } from './muscleMap';

export interface ExerciseMistakeItem {
  title: string;
  detail: string;
}

export interface FullExerciseGuide {
  id: string;
  instructions: [string, string];
  focusArea: {
    primary: GuideMuscleId[];
    secondary: GuideMuscleId[];
  };
  commonMistakes: ExerciseMistakeItem[];
  breathingTips: string[];
  /** Optional verified YouTube video ID. Omit when unverified so UI shows YouTube search button. */
  youtubeVideoId?: string;
}

interface RawGuideContent {
  instructions: [string, string];
  commonMistakes: ExerciseMistakeItem[];
  breathingTips: string[];
  youtubeVideoId?: string;
}

const FULL_GUIDE_ALIASES: Record<string, string> = {
  burpee: 'burpees',
  'mountain-climber': 'mountain-climbers',
  'bicycle-crunch': 'bicycle-crunches',
  'bodyweight-squat': 'squat',
  squats: 'squat',
  lunge: 'lunges',
  'step-up': 'step-ups',
  'leg-raise': 'leg-raises',
  'calf-raise': 'calf-raises',
  'butt-kick': 'butt-kicks',
  dip: 'bench-dips',
  dips: 'bench-dips',
  'tricep-dips': 'bench-dips',
  'forearm-plank': 'plank',
  'push-ups': 'push-up',
  pushup: 'push-up',
  'jumping-jacks': 'jumping-jack',
  'shoulder-taps': 'plank-shoulder-taps',
  inchworms: 'inchworm',
  'child-pose': 'childs-pose',
  "child's-pose": 'childs-pose',
  'cat-cow-stretch': 'cat-cow',
  'cross-body-shoulder-stretch': 'shoulder-stretch',
  'tricep-stretch': 'overhead-tricep-stretch',
  'chest-stretch': 'chest-doorway-stretch',
};

const HOSTED_EXERCISE_GUIDES: Record<string, RawGuideContent> = {
  'arm-circles': {
    instructions: [
      'Stand tall with your feet hip-width apart, core lightly braced, and raise both arms straight out to your sides at shoulder height with palms facing down.',
      'Draw smooth, controlled circles forward with both arms for half the set, then pause briefly and reverse direction to warm up the shoulder joints evenly.',
    ],
    commonMistakes: [
      { title: 'Shrugging your shoulders', detail: 'Keep your shoulders relaxed down away from your ears so tension stays in the deltoids rather than your neck.' },
      { title: 'Swinging too fast', detail: 'Rushing turns the move into momentum. Slow down and trace crisp, symmetrical circles.' },
      { title: 'Arching your lower back', detail: 'Tuck your ribs slightly down and brace your midsection so only your arms move.' },
      { title: 'Dropping arms below shoulder line', detail: 'Maintain a steady level height to warm up the full shoulder capsule effectively.' },
    ],
    breathingTips: [
      'Inhale smoothly through your nose and exhale steadily through your mouth at an easy pace.',
      'Keep your jaw and neck relaxed—never hold your breath while circling.',
    ],
  },
  'jumping-jack': {
    instructions: [
      'Stand upright with your feet together, knees softly unlocked, and your arms resting naturally down against your sides.',
      'Jump your feet out wider than shoulder-width while sweeping both arms overhead, then immediately rebound back to the starting position with a light, quiet landing.',
    ],
    commonMistakes: [
      { title: 'Landing flat-footed', detail: 'Absorb each jump on the balls of your feet with soft knees to protect your ankles and joints.' },
      { title: 'Slapping hands aggressively overhead', detail: 'Stop smoothly with control above your head to keep shoulder movement clean and tension-free.' },
      { title: 'Letting knees cave inward', detail: 'Keep your knees tracking comfortably in line with your toes every time you land wide.' },
      { title: 'Rushing without rhythm', detail: 'Pick a steady, sustainable tempo so your breathing stays smooth throughout the set.' },
    ],
    breathingTips: [
      'Inhale as you jump your feet apart and raise your arms overhead.',
      'Exhale smoothly as you bring your feet and hands back together.',
      'Find a steady rhythmic breath to keep your heart rate controlled.',
    ],
  },
  inchworm: {
    instructions: [
      'Stand tall with your feet hip-width apart. Hinge at your hips with a slight bend in your knees and place both palms flat on the floor in front of your toes.',
      'Walk your hands forward steadily until you reach a strong high-plank position with wrists under shoulders. Pause for a beat, then walk your hands back to your feet and stand tall.',
    ],
    commonMistakes: [
      { title: 'Sagging hips in the plank', detail: 'Squeeze your glutes and brace your abs firmly as your hands walk out past your shoulders.' },
      { title: 'Rushing the hand walk', detail: 'Take small, deliberate palm steps to build shoulder stability and enjoy the hamstring stretch.' },
      { title: 'Forcing locked knees', detail: 'If your hamstrings feel tight, allow a soft bend in your knees while keeping your spine long.' },
    ],
    breathingTips: [
      'Inhale tall at the start and while hinging down toward the floor.',
      'Exhale steadily as you walk your hands out into the high plank.',
      'Keep breathing smoothly during the pause and as you walk back up.',
    ],
  },
  'push-up': {
    instructions: [
      'Start in a high plank with your palms planted firmly just outside shoulder-width, fingers spread, and your body forming one straight line from head to heels.',
      'Bend your elbows at roughly a 45-degree angle to lower your chest smoothly toward the floor. Pause briefly just above the ground, then press firmly back to full arm extension.',
    ],
    commonMistakes: [
      { title: 'Hips sagging toward the floor', detail: 'Tighten your abs and squeeze your glutes to maintain a neutral, straight spine on every rep.' },
      { title: 'Elbows flaring straight out', detail: 'Tuck your elbows about 45 degrees from your torso to protect your shoulders and engage your chest.' },
      { title: 'Dropping your head forward', detail: 'Keep your gaze slightly ahead of your fingertips so your neck stays aligned with your back.' },
      { title: 'Cutting reps short', detail: 'Lower smoothly with full control and press all the way up to build complete strength.' },
    ],
    breathingTips: [
      'Inhale slowly as you bend your elbows and lower your chest down.',
      'Exhale firmly as you push the floor away back to the top position.',
      'Keep your core lightly braced without holding your breath at the bottom.',
    ],
  },
  'pike-push-up': {
    instructions: [
      'Begin in a downward-dog or inverted-V position with your hands slightly wider than shoulders, arms straight, hips lifted high, and heels reaching comfortably toward the floor.',
      'Bend your elbows to lower the crown of your head forward and down between your hands—forming a triangle with your palms—then press powerfully back up to the starting V.',
    ],
    commonMistakes: [
      { title: 'Dropping hips into a flat plank', detail: 'Keep your hips lifted high so the pressing angle targets your shoulders instead of your chest.' },
      { title: 'Flaring elbows straight out sideways', detail: 'Angle your elbows slightly back to keep the shoulder joints stacked and safe.' },
      { title: 'Looking straight up at your knees', detail: 'Look slightly toward your hands to let your forehead and crown travel smoothly forward.' },
      { title: 'Rushing the lowering phase', detail: 'Control the descent gently so you never bump your head against the floor.' },
    ],
    breathingTips: [
      'Inhale as you lower your head diagonally toward the floor.',
      'Exhale steadily as you press back up into the high pike position.',
    ],
  },
  'bench-dips': {
    instructions: [
      'Sit on the edge of a sturdy bench or chair with your palms gripping the front edge beside your hips. Walk your feet forward until your hips slide clear of the edge and your shoulders sit stacked over your wrists.',
      'Bend your elbows straight behind you to lower your hips smoothly until your upper arms are roughly parallel to the floor, then drive through your palms to straighten your arms back up.',
    ],
    commonMistakes: [
      { title: 'Shoulders rolling forward and up', detail: 'Keep your chest open and shoulder blades pulled down away from your ears throughout.' },
      { title: 'Drifting hips too far away', detail: 'Keep your lower back skimming close to the bench edge to avoid excess shoulder strain.' },
      { title: 'Dropping too deep', detail: 'Stop when elbows reach about 90 degrees—going past parallel puts unnecessary stress on the joints.' },
      { title: 'Flaring elbows outward', detail: 'Point both elbows straight back behind you to isolate the triceps cleanly.' },
    ],
    breathingTips: [
      'Inhale smoothly as you lower your hips down toward the floor.',
      'Exhale strongly as you press through your palms to straighten your elbows.',
    ],
  },
  'plank-shoulder-taps': {
    instructions: [
      'Set up in a straight high plank with hands directly under your shoulders and your feet set slightly wider than hip-width for a stable base.',
      'Brace your core firmly, lift your right hand to gently tap your left shoulder without twisting your hips, set it softly back down, and alternate sides.',
    ],
    commonMistakes: [
      { title: 'Hips swaying side to side', detail: 'Widen your stance and squeeze your abs and glutes tightly to keep your pelvis level.' },
      { title: 'Rushing through alternating taps', detail: 'Slow down and hold briefly on one arm so your core does the stabilizing work.' },
      { title: 'Dropping hips or piking up', detail: 'Maintain one crisp straight line from crown to heels from start to finish.' },
    ],
    breathingTips: [
      'Exhale softly each time you lift a hand to tap the opposite shoulder.',
      'Inhale as you place your palm back on the floor and stabilize.',
      'Avoid holding your breath—steady breathing keeps your core rock solid.',
    ],
  },
  burpees: {
    instructions: [
      'Stand tall with feet shoulder-width apart. Squat down and place both hands firmly on the floor right in front of your feet.',
      'Jump or step your feet back into a solid high plank, return them back up near your hands, and explode gently upward into a vertical jump with arms overhead.',
    ],
    commonMistakes: [
      { title: 'Lower back sagging in plank', detail: 'Brace your core immediately as your feet hit the back so your hips stay level.' },
      { title: 'Landing heavily on flat feet', detail: 'Land softly through the balls of your feet with bent knees to absorb impact.' },
      { title: 'Rushing past good form', detail: 'Break the move into crisp checkpoints—plank, jump in, jump tall—at a sustainable pace.' },
      { title: 'Holding your breath', detail: 'Continuous cardio demands steady breathing so you do not gas out early.' },
    ],
    breathingTips: [
      'Exhale as you shoot your feet back into the plank.',
      'Inhale as you hop your feet back toward your hands.',
      'Exhale powerfully as you jump up and reach overhead.',
    ],
  },
  'mountain-climbers': {
    instructions: [
      'Start in a strong high-plank position with wrists stacked directly beneath your shoulders, core braced tight, and legs extended straight behind you.',
      'Drive one knee smoothly forward toward your chest while keeping your hips low, then switch legs in a rhythmic running motion without bouncing your torso.',
    ],
    commonMistakes: [
      { title: 'Hips bouncing up into a pike', detail: 'Keep your shoulders over your wrists and hips level with your torso throughout.' },
      { title: 'Tapping toes heavily', detail: 'Move lightly on the balls of your feet to keep tension in your core rather than your joints.' },
      { title: 'Rounding the upper back', detail: 'Press the floor away lightly and keep your chest open with a neutral neck.' },
      { title: 'Going faster than you can control', detail: 'Choose a crisp tempo where your abs stay engaged on every knee drive.' },
    ],
    breathingTips: [
      'Keep a fast, light rhythmic breath—avoid holding your breath when the pace rises.',
      'Exhale every two to three knee drives to keep your core braced steadily.',
    ],
  },
  'bicycle-crunches': {
    instructions: [
      'Lie flat on your back with knees bent, feet lifted into a tabletop position, and fingertips resting very lightly behind your temples.',
      'Lift your shoulder blades off the mat and gently rotate your right elbow toward your left knee while extending your right leg long. Alternate smoothly side to side.',
    ],
    commonMistakes: [
      { title: 'Pulling forward on your neck', detail: 'Keep your elbows wide and fingertips feather-light; rotate from your ribcage, not your head.' },
      { title: 'Rushing like a sprint', detail: 'Slow each twist down by one second so your obliques fully contract on every rep.' },
      { title: 'Arching your lower back', detail: 'Press your lower back gently into the floor—raise the extended leg higher if needed.' },
    ],
    breathingTips: [
      'Exhale smoothly as you twist across to meet the opposite knee.',
      'Inhale briefly as you pass through the center and switch sides.',
    ],
  },
  squat: {
    instructions: [
      'Stand tall with your feet slightly wider than shoulder-width, toes turned gently outward, and your weight balanced evenly across the middle of each foot.',
      'Sit your hips back and down as if lowering onto a low chair while keeping your chest lifted and knees tracking over your toes. Drive firmly through your heels to stand tall.',
    ],
    commonMistakes: [
      { title: 'Knees caving inward', detail: 'Actively press both knees slightly outward in line with your second and third toes.' },
      { title: 'Heels lifting off the floor', detail: 'Shift your weight back toward your heels and mid-foot as you sink down.' },
      { title: 'Rounding your chest downward', detail: 'Look straight ahead and keep your ribcage lifted throughout the descent.' },
      { title: 'Rushing out of the bottom', detail: 'Pause briefly at the bottom and stand up smoothly with full glute control.' },
    ],
    breathingTips: [
      'Inhale smoothly as you bend your knees and lower your hips down.',
      'Exhale firmly as you drive through your heels back to standing.',
    ],
  },
  lunges: {
    instructions: [
      'Stand tall with your feet hip-width apart and hands on your hips or relaxed at your sides for balance.',
      'Take a comfortable step forward and lower straight down until both knees bend to about 90 degrees, with your back knee hovering softly above the floor. Push through your front heel to return and switch legs.',
    ],
    commonMistakes: [
      { title: 'Taking too short a step', detail: 'Step far enough forward so your front shin stays roughly vertical and your heel remains flat.' },
      { title: 'Leaning torso forward', detail: 'Keep your chest proud and shoulders stacked directly above your hips.' },
      { title: 'Front knee wobbling inward', detail: 'Press your front knee gently outward to align directly over your ankle and toes.' },
      { title: 'Banging your back knee down', detail: 'Control the bottom inch smoothly so your back knee kisses or hovers above the floor.' },
    ],
    breathingTips: [
      'Inhale as you step forward and lower into the lunge.',
      'Exhale steadily as you push through your front heel back to the start.',
    ],
  },
  'glute-bridge': {
    instructions: [
      'Lie on your back with knees bent, feet planted flat on the floor about hip-width apart, and your heels positioned close enough that your fingertips can nearly brush them.',
      'Drive through both heels to lift your hips until your shoulders, hips, and knees form one straight line. Squeeze your glutes firmly at the top for a second, then lower slowly.',
    ],
    commonMistakes: [
      { title: 'Over-arching your lower back', detail: 'Stop lifting when your hips hit a straight line and keep your ribs tucked down.' },
      { title: 'Pushing through your toes', detail: 'Press solidly through your heels so your glutes and hamstrings take the work.' },
      { title: 'Skipping the top squeeze', detail: 'Hold the top for one full second with your glutes engaged before descending.' },
    ],
    breathingTips: [
      'Exhale firmly as you drive your hips upward and squeeze your glutes.',
      'Inhale slowly as you lower your hips back down to the mat.',
    ],
  },
  'calf-raises': {
    instructions: [
      'Stand tall with feet hip-width apart and weight balanced evenly across both feet. Rest fingertips lightly against a wall if you want extra balance.',
      'Press strongly through the balls of your feet to lift your heels as high as comfortable, pause briefly at the top, and lower slowly back down with control.',
    ],
    commonMistakes: [
      { title: 'Bouncing rapidly at the bottom', detail: 'Lower smoothly and pause a split second instead of using springy momentum.' },
      { title: 'Rolling ankles outward', detail: 'Keep even pressure through your big toe mound as you rise to the top.' },
      { title: 'Bending your knees forward', detail: 'Keep your legs straight and tall so your calves handle the full range of motion.' },
    ],
    breathingTips: [
      'Exhale smoothly as you rise up onto the balls of your feet.',
      'Inhale gently as you lower your heels back toward the floor.',
    ],
  },
  plank: {
    instructions: [
      'Place your forearms flat on the mat with elbows directly beneath your shoulders, forearms parallel or hands clasped comfortably, and extend both legs back onto your toes.',
      'Squeeze your glutes, pull your belly button lightly toward your spine, and hold one long straight line from the crown of your head down to your heels.',
    ],
    commonMistakes: [
      { title: 'Hips sagging downward', detail: 'Tuck your tailbone slightly and tighten your abs and glutes to protect your lower back.' },
      { title: 'Hips piked too high', detail: 'Lower your hips into alignment so your core—not just your shoulders—stays loaded.' },
      { title: 'Dropping your head down', detail: 'Look straight between your forearms to keep your neck neutral and long.' },
      { title: 'Clenching hands and jaw', detail: 'Keep your neck, shoulders, and face calm while bracing only your midsection.' },
    ],
    breathingTips: [
      'Take slow, controlled nasal breaths while keeping your abs braced.',
      'Exhale steadily through your mouth without letting your hips drop.',
      'Never hold your breath during an isometric hold.',
    ],
  },
  'high-knees': {
    instructions: [
      'Stand upright with feet hip-width apart, shoulders relaxed, and elbows bent comfortably at 90 degrees beside your torso.',
      'Quickly drive one knee upward toward hip height while swinging the opposite arm forward, alternating legs smoothly on the balls of your feet.',
    ],
    commonMistakes: [
      { title: 'Leaning backward to lift knees', detail: 'Stay tall with a slight forward lean so your abs and hip flexors lift the leg.' },
      { title: 'Landing heavily on your heels', detail: 'Stay springy and light on the balls of your feet to stay quiet and fast.' },
      { title: 'Keeping knees too low', detail: 'Slow your cadence slightly if needed so each knee genuinely reaches hip height.' },
    ],
    breathingTips: [
      'Maintain a brisk, steady inhale-and-exhale rhythm matched to your steps.',
      'Breathe through both nose and mouth if intensity climbs so you stay relaxed.',
    ],
  },
  'butt-kicks': {
    instructions: [
      'Stand tall with feet hip-width apart, arms bent at your sides, and gaze straight ahead.',
      'Jog lightly in place while flicking each heel smoothly back toward your glutes, pumping your arms rhythmically and keeping your chest lifted.',
    ],
    commonMistakes: [
      { title: 'Hunching forward at the waist', detail: 'Keep your torso tall and shoulders relaxed so your hamstrings do the curling.' },
      { title: 'Driving knees forward instead of heels back', detail: 'Keep thighs pointing roughly down toward the floor while pulling heels behind you.' },
      { title: 'Heavy flat-foot landings', detail: 'Stay light and quiet on the balls of your feet for smooth joint-friendly rhythm.' },
    ],
    breathingTips: [
      'Inhale and exhale evenly in a relaxed jogging cadence.',
      'Keep your shoulders dropped away from your ears as you breathe.',
    ],
  },
  'wall-sit': {
    instructions: [
      'Stand with your back resting flat against a sturdy wall, feet shoulder-width apart and stepped roughly two feet out in front of you.',
      'Slide your back down the wall until your knees bend near 90 degrees and your thighs are parallel to the floor. Press gently into the wall and hold steady.',
    ],
    commonMistakes: [
      { title: 'Pushing hands onto your thighs', detail: 'Keep your hands off your legs or lightly crossed at your chest so your quads take the full load.' },
      { title: 'Letting knees collapse inward', detail: 'Keep your knees aligned directly over your ankles and pointing forward.' },
      { title: 'Rounding your lower back off the wall', detail: 'Keep your entire back—from shoulders to lower spine—resting evenly against the wall.' },
      { title: 'Standing too shallow or too close', detail: 'Walk your feet slightly farther out if your heels start lifting or knees jut over your toes.' },
    ],
    breathingTips: [
      'Breathe slowly and deeply into your belly to stay calm as your quads burn.',
      'Exhale slowly through pursed lips to ease tension in your neck and shoulders.',
    ],
  },
  'side-plank': {
    instructions: [
      'Lie on one side with your legs extended straight and stacked, propping yourself up on your bottom forearm with the elbow directly beneath your shoulder.',
      'Press through your forearm and side of your bottom foot to lift your hips high until your body forms a straight diagonal line. Hold smoothly, then repeat on the opposite side.',
    ],
    commonMistakes: [
      { title: 'Hips dipping toward the floor', detail: 'Actively press your bottom hip upward to engage your lower oblique continuously.' },
      { title: 'Rolling your top shoulder forward', detail: 'Keep your chest open and shoulders stacked directly above one another.' },
      { title: 'Elbow placed too far away', detail: 'Stack your elbow straight under your shoulder joint for strong, comfortable support.' },
    ],
    breathingTips: [
      'Inhale smoothly through your nose while keeping your waist lifted.',
      'Exhale steadily without letting your ribcage collapse toward the mat.',
    ],
  },
  'russian-twist': {
    instructions: [
      'Sit on the floor with knees bent, feet planted lightly (or slightly elevated for more challenge), and lean your torso back about 45 degrees with a long, flat spine.',
      'Clasp your hands at chest height and rotate your ribcage smoothly to one side, pausing briefly before twisting across to the opposite side.',
    ],
    commonMistakes: [
      { title: 'Moving only your arms', detail: 'Turn your shoulders and chest together so your obliques actually drive each rotation.' },
      { title: 'Rounding your lower back', detail: 'Keep your chest lifted and proud; lower your heels to the floor if your spine starts curving.' },
      { title: 'Twisting too fast with momentum', detail: 'Control every twist side to side for clean tension through your midsection.' },
    ],
    breathingTips: [
      'Exhale softly as you rotate your chest toward each side.',
      'Inhale briefly as you pass through the center position.',
    ],
  },
  'leg-raises': {
    instructions: [
      'Lie flat on your back with legs extended straight together and palms pressed gently beside your hips (or tucked lightly beneath your tailbone for extra support).',
      'Press your lower back firmly into the floor, lift both straight legs smoothly up toward 90 degrees, then lower them slowly back down until just above the ground without arching.',
    ],
    commonMistakes: [
      { title: 'Lower back lifting off the floor', detail: 'Stop lowering as soon as your spine begins to arch, or bend your knees slightly.' },
      { title: 'Dropping legs rapidly down', detail: 'Take 2–3 full seconds on the lowering phase to maximize lower-ab engagement.' },
      { title: 'Using hip momentum to swing up', detail: 'Move smoothly from a controlled hover without bouncing off the mat.' },
    ],
    breathingTips: [
      'Exhale firmly as you lift both legs upward toward the ceiling.',
      'Inhale smoothly as you lower your legs slowly back toward the floor.',
    ],
  },
  'flutter-kicks': {
    instructions: [
      'Lie flat on your back with your legs straight, hands resting flat beside your hips or under your lower glutes, and your lower back pressed securely into the floor.',
      'Lift both heels a few inches off the floor and perform small, crisp alternating scissor kicks upward and downward while keeping your core braced tight.',
    ],
    commonMistakes: [
      { title: 'Arching your lower back', detail: 'Raise your legs slightly higher so your lumbar spine stays glued to the mat.' },
      { title: 'Kicking too wide and fast', detail: 'Keep kicks small, controlled, and rhythmic rather than wild swings.' },
      { title: 'Straining your neck upward', detail: 'Keep your head and shoulders resting calmly on the floor or gently lifted with a relaxed chin.' },
    ],
    breathingTips: [
      'Breathe in short, steady rhythmic cycles—never hold your breath during the flutter.',
      'Exhale smoothly every few kicks to keep your deep core engaged.',
    ],
  },
  superman: {
    instructions: [
      'Lie face down on your mat with your arms extended straight overhead in front of you, legs long behind you, and your gaze directed gently at the floor.',
      'Simultaneously squeeze your glutes and lower back to lift your chest, arms, and thighs a few inches off the mat. Pause briefly at the top, then lower softly back down.',
    ],
    commonMistakes: [
      { title: 'Cranking your head backward', detail: 'Look straight down at the floor so your neck stays long and aligned with your spine.' },
      { title: 'Hyper-extending too high', detail: 'Lift only a few inches until you feel clean tension along your back and glutes.' },
      { title: 'Jerking upward using momentum', detail: 'Lift smoothly, hold one to two seconds, and lower back down with control.' },
    ],
    breathingTips: [
      'Inhale calmly right before lifting off the floor.',
      'Exhale softly as you hold the peak contraction and lower back down.',
    ],
  },
  'reverse-crunch': {
    instructions: [
      'Lie on your back with arms resting flat at your sides, knees bent at roughly 90 degrees, and shins lifted off the mat.',
      'Contract your lower abs to gently curl your tailbone and hips slightly up off the floor toward your ribs, then lower slowly back to the starting angle without swinging.',
    ],
    commonMistakes: [
      { title: 'Swinging legs up with momentum', detail: 'Keep the curl small and deliberate—imagine bringing your pelvis toward your ribcage.' },
      { title: 'Pushing down hard with your hands', detail: 'Keep your arms and shoulders relaxed so your abs initiate every inch of lift.' },
      { title: 'Letting your lower back slam down', detail: 'Unroll one vertebra at a time back onto the mat with full control.' },
    ],
    breathingTips: [
      'Exhale firmly as you curl your hips gently off the mat.',
      'Inhale slowly as you unroll and return your hips down.',
    ],
  },
  'diamond-push-up': {
    instructions: [
      'Start in a high plank and bring your hands close beneath your chest so your index fingers and thumbs touch lightly to form a diamond or triangle shape.',
      'Keep your body rigid and elbows tucked comfortably close to your ribs as you lower your chest toward your hands, then press firmly back up to straight arms.',
    ],
    commonMistakes: [
      { title: 'Flaring elbows out sideways', detail: 'Track your elbows close beside your torso to target the triceps and protect your wrists.' },
      { title: 'Sagging your midsection', detail: 'Brace your abs and squeeze your glutes to hold one straight plank line.' },
      { title: 'Partial range of motion', detail: 'Lower smoothly toward your hands—use knees down if needed for clean full reps.' },
    ],
    breathingTips: [
      'Inhale steadily as you lower your chest toward the diamond.',
      'Exhale firmly as you straighten your arms back to the top.',
    ],
  },
  'sumo-squat': {
    instructions: [
      'Stand with your feet set noticeably wider than shoulder-width and your toes rotated outward around 35 to 45 degrees.',
      'Lower your hips straight down between your knees while keeping your chest upright and inner thighs active, then press solidly through your heels to stand back up.',
    ],
    commonMistakes: [
      { title: 'Knees caving inward', detail: 'Actively track both knees directly outward over your turned-out toes.' },
      { title: 'Leaning too far forward', detail: 'Keep your shoulders stacked tall over your hips for a clean vertical descent.' },
      { title: 'Shortening the stance', detail: 'Set feet wide enough that your shins stay nearly vertical at the bottom.' },
    ],
    breathingTips: [
      'Inhale smoothly as you lower your hips down between your knees.',
      'Exhale powerfully as you press through your heels and squeeze your glutes at the top.',
    ],
  },
  'lateral-lunge': {
    instructions: [
      'Stand tall with feet together, hands clasped lightly at chest level, and shoulders pulled back.',
      'Take a wide step straight out to one side, bend the stepping knee while pushing your hips back, and keep your opposite leg long and straight. Push firmly off the bent leg to return and switch sides.',
    ],
    commonMistakes: [
      { title: 'Stepping knee drifting inward', detail: 'Align your bent knee cleanly over your stepping foot and keep the heel flat.' },
      { title: 'Hunching your chest over your thigh', detail: 'Hinge at the hips with a flat back and keep your eyes forward.' },
      { title: 'Shifting weight onto the straight leg', detail: 'Sink into the stepping glute and quad while keeping the straight leg grounded.' },
    ],
    breathingTips: [
      'Inhale as you step out laterally and sink down into the hip.',
      'Exhale strongly as you drive off the bent foot back to standing.',
    ],
  },
  'step-ups': {
    instructions: [
      'Stand facing a sturdy step or low bench with feet hip-width apart and place your entire leading foot solidly onto the top surface.',
      'Lean slightly forward, press down firmly through your front heel to stand tall on the step, then lower yourself back down slowly with complete control before switching legs.',
    ],
    commonMistakes: [
      { title: 'Pushing off the back foot', detail: 'Focus on driving almost entirely through the elevated front heel rather than springing off the floor.' },
      { title: 'Dropping down rapidly', detail: 'Lower smoothly back to the mat to train knee stability and eccentric leg strength.' },
      { title: 'Front knee wobbling inward', detail: 'Guide your knee straight over your toes throughout the entire step up and down.' },
    ],
    breathingTips: [
      'Exhale smoothly as you drive upward onto the step.',
      'Inhale with control as you lower your trailing foot back to the floor.',
    ],
  },
  skaters: {
    instructions: [
      'Stand tall on one side of your space with knees slightly bent and torso hinged gently forward like a speed skater.',
      'Bound laterally onto your opposite foot while sweeping your trailing leg lightly behind your standing ankle for balance. Land softly with a bent knee and rebound cleanly back side to side.',
    ],
    commonMistakes: [
      { title: 'Landing stiff-legged', detail: 'Absorb every lateral hop smoothly by bending your knee and sitting your hip slightly back.' },
      { title: 'Slouching your upper back', detail: 'Keep your chest proud and core braced so your spine stays long on every glide.' },
      { title: 'Jumping too wide before building balance', detail: 'Start with smaller controlled hops and expand width only once landings feel quiet.' },
    ],
    breathingTips: [
      'Keep a smooth rhythmic breath—exhale softly on each lateral push-off.',
      'Avoid holding your breath during fast alternating hops.',
    ],
  },
  'childs-pose': {
    instructions: [
      'Kneel comfortably on the mat with your big toes touching and knees separated slightly wider than hip-width.',
      'Sit your hips slowly back toward your heels while walking your palms straight forward along the floor, letting your chest melt downward and your forehead rest softly on the mat.',
    ],
    commonMistakes: [
      { title: 'Holding tension in your shoulders', detail: 'Let your elbows soften toward the ground and relax your neck completely.' },
      { title: 'Forcing hips onto heels through knee pain', detail: 'Place a folded towel behind your knees or stay slightly lifted if your knees feel tight.' },
      { title: 'Rushing out of the stretch', detail: 'Give yourself several slow, deep breaths so your lower back can fully decompress.' },
    ],
    breathingTips: [
      'Inhale deeply into the back and sides of your ribcage.',
      'Exhale slowly and completely, letting your shoulders and lower back release downward.',
    ],
  },
  'cobra-stretch': {
    instructions: [
      'Lie face down on the mat with your legs relaxed long behind you and your palms planted flat beneath your shoulders, elbows tucked close to your ribs.',
      'Press softly into your palms to lift your chest and head upward while keeping your hips grounded comfortably on the floor and shoulders dropped down away from your ears.',
    ],
    commonMistakes: [
      { title: 'Shrugging shoulders up toward ears', detail: 'Draw your shoulder blades back and down to keep your neck long and open.' },
      { title: 'Locking elbows painfully', detail: 'Maintain a soft bend in your elbows so the stretch stays smooth across your abs.' },
      { title: 'Crunching your lower back', detail: 'Lift only to gentle mild tension—stop immediately if you feel any pinching.' },
    ],
    breathingTips: [
      'Inhale slowly as you lift your chest forward and upward.',
      'Exhale softly to relax your abdominal wall and deepen the calm hold.',
    ],
  },
  'chest-doorway-stretch': {
    instructions: [
      'Stand centered in an open doorway with your elbows bent at 90 degrees and forearms resting vertically against both sides of the frame.',
      'Step one foot gently forward and lean your chest softly through the doorway until you feel a clean, comfortable opening across your pectorals and front shoulders.',
    ],
    commonMistakes: [
      { title: 'Arching your lower back forward', detail: 'Keep your ribs tucked lightly down so the stretch opens your chest instead of straining your spine.' },
      { title: 'Forcing the lean too deeply', detail: 'Ease gently into mild tension—never push into sharp front-shoulder discomfort.' },
      { title: 'Poking your chin forward', detail: 'Keep your head neutral and stacked squarely over your shoulders.' },
    ],
    breathingTips: [
      'Inhale slowly to expand your ribcage and broaden your collarbones.',
      'Exhale gently and allow your shoulders to drop down and relax.',
    ],
  },
  'overhead-tricep-stretch': {
    instructions: [
      'Stand or sit tall with your core lightly braced. Raise one arm straight overhead and bend the elbow so your hand drops gently behind the base of your neck.',
      'Use your opposite hand to hold the raised elbow lightly and draw it slightly inward toward the center of your head until you feel a gentle stretch down the back of your upper arm.',
    ],
    commonMistakes: [
      { title: 'Pushing your chin forward into your arm', detail: 'Keep your gaze level and neck upright by relaxing the shoulder gently back.' },
      { title: 'Arching your lower ribs out', detail: 'Brace your abs softly so your torso remains tall and stacked.' },
      { title: 'Pulling forcefully on the joint', detail: 'Apply only light fingertip pressure to enjoy a safe, steady stretch.' },
    ],
    breathingTips: [
      'Inhale tall through the spine before easing into the stretch.',
      'Exhale smoothly as you relax tension down the back of the arm.',
    ],
  },
  'hamstring-stretch': {
    instructions: [
      'Sit tall on the floor with both legs extended straight in front of you and your toes pointing softly upward toward the ceiling.',
      'Hinge slowly forward from your hips with a flat, long spine and reach gently toward your shins, ankles, or toes until you feel calm lengthening behind your thighs.',
    ],
    commonMistakes: [
      { title: 'Rounding your upper back sharply', detail: 'Lead with your chest instead of trying to force your forehead down to your knees.' },
      { title: 'Bouncing forward repeatedly', detail: 'Hold one calm, still position and let slow breaths gradually create more space.' },
      { title: 'Forcing locked knees through tightness', detail: 'Keep a slight soft bend in your knees if the stretch feels too sharp behind the joints.' },
    ],
    breathingTips: [
      'Inhale gently to lengthen your spine upward.',
      'Exhale softly as you hinge a fraction deeper forward.',
    ],
  },
  'quad-stretch': {
    instructions: [
      'Stand tall on one leg, resting your free fingertips lightly against a wall or chair for steady balance if helpful.',
      'Bend your opposite knee behind you, catch your ankle gently with your hand, and draw your heel calmly toward your glutes while keeping both knees close together.',
    ],
    commonMistakes: [
      { title: 'Letting the bent knee flare out sideways', detail: 'Keep both thighs parallel to each other for a clean front-thigh stretch.' },
      { title: 'Leaning forward or arching the back', detail: 'Stand tall and gently tuck your hips forward slightly to deepen the stretch safely.' },
      { title: 'Yanking your ankle too hard', detail: 'Ease in gradually and stop at comfortable mild tension.' },
    ],
    breathingTips: [
      'Take slow, balanced breaths to keep your standing leg steady.',
      'Exhale gently as you guide your heel comfortably closer.',
    ],
  },
  'shoulder-stretch': {
    instructions: [
      'Stand upright with your feet hip-width apart and shoulders relaxed away from your ears.',
      'Bring one straight arm horizontally across your chest, hook your opposite forearm gently around the upper arm near the elbow, and draw it comfortably close until you feel a stretch across the back of the shoulder.',
    ],
    commonMistakes: [
      { title: 'Shrugging the stretched shoulder upward', detail: 'Actively press that shoulder blade softly down away from your ear.' },
      { title: 'Pressing directly against the elbow joint', detail: 'Hook your opposite forearm slightly above or below the elbow for smooth joint comfort.' },
      { title: 'Twisting your whole torso sideways', detail: 'Keep your chest and hips squared cleanly forward.' },
    ],
    breathingTips: [
      'Inhale evenly to keep your posture tall and chest open.',
      'Exhale gently to release tightness across the rear shoulder and upper back.',
    ],
  },
  'hip-flexor-stretch': {
    instructions: [
      'Come into a half-kneeling lunge position with your front foot flat on the floor directly beneath your front knee and your back knee resting softly on a mat or folded towel.',
      'Rest your hands lightly on your front thigh, gently tuck your tailbone under, and glide your hips smoothly forward until you feel an open stretch down the front of your back hip.',
    ],
    commonMistakes: [
      { title: 'Over-arching your lower back', detail: 'Tuck your pelvis slightly under first so the stretch stays in the hip flexor rather than the spine.' },
      { title: 'Leaning your chest down onto the front knee', detail: 'Keep your torso tall and stacked upright above your hips.' },
      { title: 'Letting the front knee travel far past toes', detail: 'Step your front foot forward slightly so your shin stays vertical as you glide.' },
    ],
    breathingTips: [
      'Inhale tall through the crown of your head.',
      'Exhale slowly as your hips glide softly forward and open up.',
    ],
  },
  'cat-cow': {
    instructions: [
      'Start on all fours in a tabletop position with your wrists directly beneath your shoulders, knees directly under your hips, and spine long and neutral.',
      'Inhale to smoothly dip your belly down, widen your collarbones, and lift your gaze slightly forward (Cow). Exhale to press the mat away, round your spine gently upward, and tuck your chin (Cat).',
    ],
    commonMistakes: [
      { title: 'Moving quickly through the spine', detail: 'Articulate slowly one segment at a time to mobilize both upper and lower back.' },
      { title: 'Cranking your neck straight up', detail: 'Keep your gaze just slightly ahead so the back of your neck stays long.' },
      { title: 'Shifting hips far forward or back', detail: 'Keep hips stacked quietly above your knees and shoulders over wrists.' },
    ],
    breathingTips: [
      'Inhale smoothly as your chest opens and belly dips into Cow.',
      'Exhale slowly as you round your spine softly upward into Cat.',
    ],
  },
};

const CATALOG_FALLBACK_GUIDES: Record<string, Partial<RawGuideContent>> = {
  'dumbbell-deadlift': {
    instructions: [
      'Stand tall with feet hip-width apart holding a pair of dumbbells lightly against the front of your thighs, knees softly unlocked and shoulders pulled back.',
      'Push your hips straight backward with a flat, strong back as the weights glide closely down your legs. Pause at a comfortable hamstring stretch, then drive your hips forward to stand tall.',
    ],
    commonMistakes: [
      { title: 'Rounding your back', detail: 'Lift your chest and keep your gaze slightly ahead to protect your spine.' },
      { title: 'Letting weights drift forward', detail: 'Keep the dumbbells brushing close along your thighs and shins.' },
      { title: 'Squatting straight down instead of hinging', detail: 'Lead by sending your hips straight back behind you.' },
    ],
  },
  'dumbbell-curl': {
    instructions: [
      'Stand tall with feet hip-width apart holding dumbbells at your sides with palms facing forward and elbows tucked softly beside your ribs.',
      'Bend your elbows smoothly to curl the weights toward your shoulders without swinging your torso, pause for a beat, then lower back down slowly.',
    ],
    commonMistakes: [
      { title: 'Swinging your hips for momentum', detail: 'Brace your core and choose a lighter weight so your biceps do the work.' },
      { title: 'Elbows drifting far forward', detail: 'Keep your upper arms pinned quietly alongside your torso.' },
      { title: 'Dropping the weights fast', detail: 'Take 2 full seconds to lower with complete control.' },
    ],
  },
  'shoulder-press': {
    instructions: [
      'Stand or sit tall holding dumbbells just outside your shoulders with palms facing forward, core braced, and wrists stacked straight over elbows.',
      'Press both weights smoothly overhead until arms are straight without locking aggressively, then lower gently back to shoulder height.',
    ],
    commonMistakes: [
      { title: 'Arching your lower back', detail: 'Tuck your ribs down and squeeze your glutes to keep your spine neutral.' },
      { title: 'Shrugging ears up at the top', detail: 'Press straight up with relaxed traps and controlled shoulders.' },
      { title: 'Lowering unevenly', detail: 'Stop smoothly with elbows roughly at ear or shoulder level.' },
    ],
  },
  'bent-over-row': {
    instructions: [
      'Hinge forward at your hips about 45 degrees with knees softly bent and a flat, proud back, letting your dumbbells hang straight beneath your shoulders.',
      'Pull your elbows firmly back toward your hips while squeezing your shoulder blades together, pause briefly at the top, and lower slowly.',
    ],
    commonMistakes: [
      { title: 'Rounding the lower spine', detail: 'Brace your core tightly and hinge only as far as you can stay flat.' },
      { title: 'Pulling only with your hands', detail: 'Lead with your elbows and pinch your shoulder blades together.' },
      { title: 'Bobbing your torso upward', detail: 'Keep your torso steady at the same angle on every rep.' },
    ],
  },
  'pull-up': {
    instructions: [
      'Grip the bar slightly wider than shoulder-width with palms facing away and hang smoothly with straight arms and engaged shoulders.',
      'Drive your elbows downward toward your back pockets to pull your chest up toward the bar, pause briefly, and lower all the way down with control.',
    ],
    commonMistakes: [
      { title: 'Kipping or swinging your legs', detail: 'Keep your core braced and legs still to build clean pulling strength.' },
      { title: 'Skipping the full bottom hang', detail: 'Straighten your arms completely before starting the next rep.' },
      { title: 'Rounding shoulders forward at top', detail: 'Keep your chest proud as you clear the bar.' },
    ],
  },
};

export function resolveFullGuideId(rawId?: string): string {
  const clean = (rawId || '').trim().toLowerCase();
  if (!clean) return 'push-up';
  if (HOSTED_EXERCISE_GUIDES[clean]) return clean;
  if (FULL_GUIDE_ALIASES[clean]) return FULL_GUIDE_ALIASES[clean];
  return clean;
}

export function getFullExerciseGuide(
  catalogId?: string,
  animationId?: string,
  fallbackDescription?: string
): FullExerciseGuide {
  const animResolved = resolveFullGuideId(animationId);
  const catResolved = resolveFullGuideId(catalogId);

  const hostedMatch = HOSTED_EXERCISE_GUIDES[animResolved]
    ? animResolved
    : HOSTED_EXERCISE_GUIDES[catResolved]
      ? catResolved
      : null;

  const muscleId = GUIDE_MUSCLE_MAP[animResolved]
    ? animResolved
    : GUIDE_MUSCLE_MAP[catResolved]
      ? catResolved
      : catalogId || animationId || 'push-up';
  const focusArea = getGuideMuscleMapping(muscleId);

  if (hostedMatch) {
    const entry = HOSTED_EXERCISE_GUIDES[hostedMatch];
    return {
      id: hostedMatch,
      instructions: entry.instructions,
      focusArea:
        focusArea.primary.length > 0 || focusArea.secondary.length > 0
          ? focusArea
          : { primary: ['abs'], secondary: ['shoulders'] },
      commonMistakes: entry.commonMistakes,
      breathingTips: entry.breathingTips,
      youtubeVideoId: entry.youtubeVideoId,
    };
  }

  // Fallback for catalog/custom exercises so NO section is ever empty
  const closest = resolveClosestExercise(catalogId || animationId, catalogId || animationId);
  const legacyGuide = EXERCISE_GUIDES[closest.id];
  const catExtra = CATALOG_FALLBACK_GUIDES[closest.id];
  const catItem = getExerciseById(closest.id) || closest;

  const firstParagraph =
    catExtra?.instructions?.[0] ||
    (legacyGuide?.how ? legacyGuide.how : `Set up comfortably with steady posture for ${catItem.name}. Keep your core lightly braced and your balance centered.`);
  const secondParagraph =
    catExtra?.instructions?.[1] ||
    (fallbackDescription && fallbackDescription.trim() && fallbackDescription.trim().toLowerCase() !== firstParagraph.toLowerCase()
      ? fallbackDescription.trim()
      : catItem.tip
        ? `${catItem.tip} Move smoothly through the full range of motion and return under steady control on every rep.`
        : 'Perform each rep at a calm, controlled tempo focusing on clean alignment and smooth transitions.');

  const mistakes: ExerciseMistakeItem[] =
    catExtra?.commonMistakes && catExtra.commonMistakes.length >= 3
      ? catExtra.commonMistakes
      : [
          ...((legacyGuide?.mistakes || []).map((m) => ({
            title: m.mistake.charAt(0).toUpperCase() + m.mistake.slice(1),
            detail: `${m.fix.charAt(0).toUpperCase() + m.fix.slice(1)}.`,
          })) as ExerciseMistakeItem[]),
          {
            title: 'Rushing through reps',
            detail: 'Slow down the lowering phase so your target muscles stay engaged from start to finish.',
          },
          {
            title: 'Holding your breath',
            detail: 'Keep a smooth, steady inhale-and-exhale rhythm to stay strong and relaxed.',
          },
        ].slice(0, 4);

  const breathingTips: string[] =
    legacyGuide?.breathingTips && legacyGuide.breathingTips.length >= 2
      ? legacyGuide.breathingTips
      : catItem.category === 'Core'
        ? [
            'Exhale gently as you brace or lift into the contraction.',
            'Inhale smoothly as you lower back with control.',
            'Keep your neck relaxed and never hold your breath.',
          ]
        : catItem.category === 'Cardio'
          ? [
              'Keep a light, rhythmic breath matched to your tempo.',
              'Inhale through your nose and exhale steadily to manage effort.',
            ]
          : [
              'Inhale smoothly on the lowering phase as you prepare.',
              'Exhale firmly as you push, pull, or stand back up.',
              'Avoid holding your breath at the hardest part of each rep.',
            ];

  return {
    id: closest.id,
    instructions: [firstParagraph, secondParagraph],
    focusArea:
      focusArea.primary.length > 0 || focusArea.secondary.length > 0
        ? focusArea
        : { primary: ['abs'], secondary: ['shoulders'] },
    commonMistakes: mistakes,
    breathingTips,
  };
}

export function buildYouTubeFormSearchUrl(exerciseName: string): string {
  const query = `${(exerciseName || 'exercise').trim()} proper form`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
