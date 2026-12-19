# Counts what one running Claude Code session used. Argument: its process number. Prints counts and the model's name, never any text.
use strict; use warnings;
my ($pid) = @ARGV;
exit 1 unless ($pid // "") =~ /^\d+$/;
my $home = $ENV{CLAUDE_CONFIG_DIR} || "$ENV{HOME}/.claude";
open(my $about, "<", "$home/sessions/$pid.json") or exit 1;
my ($id) = do { local $/; <$about> } =~ /"sessionId"\s*:\s*"([0-9a-f-]+)"/ or exit 1;
opendir(my $all, "$home/projects") or exit 1;
my ($file) = grep { -f } map { "$home/projects/$_/$id.jsonl" } readdir $all;
open(my $log, "<", $file // exit 1) or exit 1;
my ($prompts, $model, $context, $shortened, %used) = (0, "", 0, 0);
while (my $line = <$log>) {
  if ($line =~ /"type":"assistant"/ && $line =~ /.*"usage":(\{"input_tokens":.*)/) {
    my $usage = $1;
    my ($name) = $line =~ /"model":"([\w.:\/\[\]-]+)"/;
    my ($message) = $line =~ /"id":"(msg_\w+)"/;
    next unless $name && $message;
    my @n = map { $usage =~ /"$_":(\d+)/ ? $1 : 0 } qw(input_tokens cache_creation_input_tokens cache_read_input_tokens output_tokens);
    $used{$message} = \@n;
    ($model, $context) = ($name, $n[0] + $n[1] + $n[2]);
  } elsif ($line =~ /"type":"user"/) {
    $prompts++ if $line =~ /"origin":\{"kind":"human"/;
  } elsif ($line =~ /"subtype":"compact_boundary"/) {
    $shortened = $1 if $line =~ /"preTokens":(\d+)/;
    $context = $1 if $line =~ /"postTokens":(\d+)/;
  }
}
my ($fresh, $cached, $written) = (0, 0, 0);
for (values %used) { $fresh += $_->[0] + $_->[1]; $cached += $_->[2]; $written += $_->[3]; }
print qq({"model":"$model","prompts":$prompts,"written":$written,"fresh":$fresh,"cached":$cached,"context":$context,"shortened":$shortened}\n);
